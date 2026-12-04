#!/usr/bin/env node
// phased-orgs state tool. Creates, checks and transitions the files in .phased-org/.
// It never starts an agent and never chooses a harness, provider or model.
// Dependency free. Node 18+.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const TPL = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'templates');
const KINDS = ['explore', 'build', 'prove', 'judge', 'ops', 'research', 'other'];
const LOG_EVENTS = ['solo', 'approval', 'charter', 'note'];
// Keys that only a state command may write.
const LOCKED = new Set([
  'state', 'wakes', 'last_woken', 'wake_reason', 'judging', 'outbox_entries', 'checkpoint_at_wake',
  'defined', 'confirmed', 'confirmed_fingerprint', 'session_key_hash', 'orchestrator_here', 'active_phase', 'created',
]);

const HELP = `phased-orgs state tool. Run from the project root. Every command takes [--dir .phased-org].

Define (only with answers the human gave; anything omitted is written as UNSET)
  init --name N --human H --mission M --harness H --provider P --model M --max-teams N --max-workers N --budget "limit"
  add-route <id> --harness H --provider P --model M --purpose "text" [--dispatch "how to start it"]
  add-phase <id> --order N --exit "checkable gate" --judge <team-id|human> --retries N [--goal "text"] [--gate-before] [--gate-after]
  add-team <id> --phases a,b --kind ${KINDS.join('|')} --route <route-id> --purpose "text"
           [--size N] [--coupled] [--name "Name"] [--in "may do"] [--out "may not do"]
  set <org|route/<id>|team/<id>|phase/<id>> key=value ...     change frontmatter values the human changed
  retire <team> --said "the human's words"

Confirm (once per session, after the human answered)
  confirm --here yes|no --said "the human's reply"            prints the session key when --here yes

Run
  status [--full] [--check] [--json]                           --full adds every gate, purpose and scope, for the human to confirm
                                                               --check exits 1 when anything is wrong
  phase <id> --because "what met the gate" [--approved "the human's words"]
  wake <team> --key K --task "text" | --task-file F  [--subject <team>] [--reads a,b] [--restore N]
  sleep <team> [--force --reason "why"]                        prints the new outbox entries
  backtrack --reason "the failed criterion"
  outbox <team>                                                prints the newest outbox entry
  log <${LOG_EVENTS.join('|')}> <subject> "detail"

Exit codes: 0 done, 1 refused or check failed, 2 usage error or no org.`;

// ---------- small helpers

function parseArgs(argv) {
  const pos = [];
  const opt = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) opt[a.slice(2)] = true;
      else { opt[a.slice(2)] = next; i++; }
    } else pos.push(a);
  }
  return { pos, opt };
}

const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const oneLine = (s) => String(s).replace(/\s+/g, ' ').trim();
const okId = (s) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s || '');
const given = (v) => (v === undefined || v === true || String(v).trim() === '' ? 'UNSET' : String(v).trim());
// Local time, so dates in the files match the human's calendar.
const local = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString(); };
const today = () => local().slice(0, 10);
const stamp = () => local().slice(0, 16);

function usage(msg) { console.error(`${msg}\nRun "org.mjs help" for the command list.`); process.exit(2); }
function refuse(msg, next) { console.error(`REFUSED: ${msg}${next ? `\nNext: ${next}` : ''}`); process.exit(1); }

function isUnset(v) {
  if (v === undefined || v === null) return true;
  const s = String(v).trim();
  if (!s) return true;
  if (/^\{\{.*\}\}$/.test(s) || /^\(.*\)$/.test(s)) return true;
  return /^(unset|default|current|same as me|optional|tbd|todo|none yet)$/i.test(s);
}
const show = (v) => (isUnset(v) ? 'UNSET' : String(v));

function front(text) {
  const out = {};
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text || '');
  if (!m) return out;
  for (const line of m[1].split(/\r?\n/)) {
    const k = /^([A-Za-z0-9_]+):\s*(.*)$/.exec(line);
    if (!k) continue;
    let v = k[2].trim();
    if (v.startsWith('[') && v.endsWith(']')) v = v.slice(1, -1).split(',').map((s) => s.trim()).filter(Boolean);
    out[k[1]] = v;
  }
  return out;
}

function setFront(text, updates) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!m) throw new Error('file has no frontmatter');
  const lines = m[1].split(/\r?\n/);
  for (const [k, raw] of Object.entries(updates)) {
    const v = Array.isArray(raw) ? `[${raw.join(', ')}]` : oneLine(raw);
    const line = v === '' ? `${k}:` : `${k}: ${v}`;
    const i = lines.findIndex((l) => l.startsWith(`${k}:`));
    if (i >= 0) lines[i] = line; else lines.push(line);
  }
  return `---\n${lines.join('\n')}\n---${text.slice(m[0].length)}`;
}

function section(text, heading) {
  const m = new RegExp(`^## ${heading}\\s*$`, 'm').exec(text || '');
  if (!m) return '';
  const rest = text.slice(m.index + m[0].length);
  const next = rest.search(/^## /m);
  return (next === -1 ? rest : rest.slice(0, next)).trim();
}

function fill(text, vars) {
  return text.replace(/\{\{(\w+)\}\}/g, (all, k) => (k in vars ? String(vars[k]) : all));
}

function mdFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((n) => n.endsWith('.md')).sort()
    .map((n) => ({ id: n.replace(/\.md$/, ''), text: read(path.join(dir, n)) || '' }));
}

const entries = (text) => (text || '').split(/^(?=## )/m).filter((p) => p.startsWith('## '));

// ---------- state

function load(dir) {
  const orgText = read(path.join(dir, 'org.md'));
  if (orgText === null) return null;
  const org = front(orgText);
  const routes = mdFiles(path.join(dir, 'routes')).map(({ id, text }) => {
    const f = front(text);
    return { id, harness: f.harness, provider: f.provider, model: f.model, purpose: f.purpose, dispatch: f.dispatch };
  });
  const phases = mdFiles(path.join(dir, 'phases')).map(({ id, text }) => {
    const f = front(text);
    return {
      id, order: Number(f.order) || 0, judge: f.judge, max_retries: f.max_retries,
      gate_before: f.human_gate_before === 'true', gate_after: f.human_gate_after === 'true',
      exit: section(text, 'Exit gate'),
    };
  }).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  const teams = [];
  const teamsDir = path.join(dir, 'teams');
  if (fs.existsSync(teamsDir)) {
    for (const id of fs.readdirSync(teamsDir).sort()) {
      const text = read(path.join(teamsDir, id, 'charter.md'));
      if (text === null) continue;
      const f = front(text);
      let ph = f.phases;
      if (!Array.isArray(ph)) ph = ph ? [ph] : (f.phase && f.phase !== 'none' ? [f.phase] : []);
      teams.push({
        id, name: f.name || id, state: f.state || 'unknown', kind: f.kind || '', phases: ph, route: f.route,
        size: f.size === undefined ? 1 : Number(f.size), independence: f.independence || 'isolated',
        wakes: Number(f.wakes) || 0, last_woken: f.last_woken || 'never', wake_reason: f.wake_reason || '',
        judging: f.judging || '', outbox_entries: Number(f.outbox_entries) || 0, checkpoint_at_wake: f.checkpoint_at_wake || '',
        purpose: section(text, 'Purpose'), scope: section(text, 'Scope'), roles: section(text, 'Roles'),
      });
    }
  }
  const approvals = (read(path.join(dir, 'approvals.md')) || '').split(/\r?\n/).filter((l) => /^\s*-\s*\[ \]/.test(l));
  const log = (read(path.join(dir, 'log', 'activations.md')) || '').split(/\r?\n/)
    .filter((l) => /^\d{4}-\d{2}-\d{2}/.test(l))
    .map((l) => { const p = l.split(' | '); return { event: p[1], subject: p[2], raw: l }; });
  const active = teams.filter((t) => t.state === 'active');
  const workers = active.reduce((n, t) => n + (Number.isInteger(t.size) ? t.size : 1), 0);
  const num = (v) => (isUnset(v) || !Number.isFinite(Number(v)) ? null : Number(v));
  return {
    dir, org, orgText, mission: section(orgText, 'Mission'), routes, phases, teams, approvals, log, active, workers,
    maxTeams: num(org.max_active_teams), maxWorkers: num(org.max_workers_total),
  };
}

// The definition is everything the human decides. State (who is awake, counters) is left out,
// so waking and sleeping do not change it and any edit to a decision does.
function fingerprint(s) {
  const o = s.org;
  return sha(JSON.stringify({
    org: [o.name, o.human, s.mission, o.max_active_teams, o.max_workers_total, o.wake_budget,
      o.orchestrator_harness, o.orchestrator_provider, o.orchestrator_model],
    routes: s.routes.map((r) => [r.id, r.harness, r.provider, r.model]),
    phases: s.phases.map((p) => [p.id, p.order, p.judge, p.max_retries, p.gate_before, p.gate_after, p.exit]),
    teams: s.teams.filter((t) => t.state !== 'retired')
      .map((t) => [t.id, t.kind, t.route, t.size, t.independence, t.phases, t.purpose, t.scope, t.roles]),
  })).slice(0, 16);
}

function problems(s) {
  const def = [];
  const conf = [];
  const run = [];
  const o = s.org;
  const routeById = new Map(s.routes.map((r) => [r.id, r]));
  const phaseIds = new Set(s.phases.map((p) => p.id));

  if (isUnset(o.name)) def.push('org name is not set');
  if (isUnset(o.human)) def.push('human is not set');
  if (isUnset(s.mission)) def.push('mission is not set');
  for (const k of ['orchestrator_harness', 'orchestrator_provider', 'orchestrator_model']) {
    if (isUnset(o[k])) def.push(`${k} is not set`);
  }
  if (s.maxTeams === null) def.push('max_active_teams is not set');
  if (s.maxWorkers === null) def.push('max_workers_total is not set');
  if (isUnset(o.wake_budget)) def.push('wake_budget is not set');

  for (const r of s.routes) {
    for (const k of ['harness', 'provider', 'model']) if (isUnset(r[k])) def.push(`route ${r.id}: ${k} is not set`);
  }
  for (const p of s.phases) {
    if (isUnset(p.exit)) def.push(`phase ${p.id}: exit gate is not set`);
    if (isUnset(p.max_retries) || !Number.isInteger(Number(p.max_retries))) def.push(`phase ${p.id}: max_retries is not set`);
    if (isUnset(p.judge)) def.push(`phase ${p.id}: judge is not set (a judge team id, or human)`);
    else if (p.judge !== 'human') {
      const j = s.teams.find((t) => t.id === p.judge && t.state !== 'retired');
      if (!j) def.push(`phase ${p.id}: judge "${p.judge}" is not a team`);
      else if (j.kind !== 'judge') def.push(`phase ${p.id}: judge "${p.judge}" is a ${j.kind} team, not a judge team`);
      else if (!j.phases.includes(p.id)) def.push(`team ${j.id}: judges phase ${p.id} but does not list it in phases`);
    }
  }
  for (const t of s.teams) {
    if (!['dormant', 'active', 'retired'].includes(t.state)) def.push(`team ${t.id}: unknown state "${t.state}"`);
    if (t.state === 'retired') continue;
    if (!KINDS.includes(t.kind)) def.push(`team ${t.id}: kind is not set`);
    if (!Number.isInteger(t.size) || t.size < 1) def.push(`team ${t.id}: size is not a whole number`);
    if (isUnset(t.purpose)) def.push(`team ${t.id}: purpose is not set`);
    if (!t.phases.length) def.push(`team ${t.id}: no phase is set`);
    for (const ph of t.phases) if (!phaseIds.has(ph)) def.push(`team ${t.id}: phase "${ph}" has no file in phases/`);
    if (isUnset(t.route)) def.push(`team ${t.id}: route is not set`);
    else if (!routeById.has(t.route)) def.push(`team ${t.id}: route "${t.route}" has no file in routes/`);
  }
  const ap = o.active_phase;
  if (ap && ap !== 'none' && !phaseIds.has(ap)) def.push(`active phase "${ap}" has no file in phases/`);

  if (String(o.defined) !== 'true') conf.push('the human has not confirmed this org');
  else if (o.confirmed_fingerprint !== fingerprint(s)) {
    conf.push(`the definition changed after the human confirmed it on ${o.confirmed || 'an unknown date'}`);
  }
  if (String(o.orchestrator_here) !== 'true') conf.push('this session is not the orchestrator seat, so it wakes no one and does none of the org\'s work');

  if (s.maxTeams !== null && s.active.length > s.maxTeams) run.push(`active teams ${s.active.length} is over max_active_teams ${s.maxTeams}`);
  if (s.maxWorkers !== null && s.workers > s.maxWorkers) run.push(`workers ${s.workers} is over max_workers_total ${s.maxWorkers}`);
  for (const t of s.active) {
    if (ap && ap !== 'none' && !t.phases.includes(ap)) run.push(`team ${t.id} is active but does not serve the active phase "${ap}"`);
  }
  return { def, conf, run, all: [...def, ...conf, ...run] };
}

function backtracks(s, phase) {
  let start = -1;
  s.log.forEach((e, i) => { if (e.event === 'phase' && e.subject === phase) start = i; });
  return s.log.slice(start + 1).filter((e) => e.event === 'backtrack' && e.subject === phase).length;
}

function need(dir) {
  const s = load(dir);
  if (!s) { console.error(`No org at ${dir}. Interview the human before creating one.`); process.exit(2); }
  return s;
}

function appendLog(dir, event, subject, detail) {
  const s = load(dir);
  const caps = `teams ${s.active.length}/${s.maxTeams ?? 'UNSET'} workers ${s.workers}/${s.maxWorkers ?? 'UNSET'}`;
  const line = `${stamp()} | ${event} | ${subject} | ${oneLine(detail).replace(/\|/g, '/')} | ${caps}\n`;
  const file = path.join(dir, 'log', 'activations.md');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, line);
}

function create(dir, rel, content, force) {
  const file = path.join(dir, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (fs.existsSync(file) && !force) { console.log(`kept    ${rel}`); return false; }
  fs.writeFileSync(file, content);
  console.log(`created ${rel}`);
  return true;
}

const tpl = (name) => fs.readFileSync(path.join(TPL, name), 'utf8');
const charterPath = (dir, id) => path.join(dir, 'teams', id, 'charter.md');
function updateCharter(dir, id, updates) {
  const f = charterPath(dir, id);
  fs.writeFileSync(f, setFront(fs.readFileSync(f, 'utf8'), updates));
}
function updateOrg(dir, updates) {
  const f = path.join(dir, 'org.md');
  fs.writeFileSync(f, setFront(fs.readFileSync(f, 'utf8'), updates));
}

// ---------- commands

const { pos, opt } = parseArgs(process.argv.slice(2));
const cmd = pos[0];
const dir = path.resolve(String(opt.dir && opt.dir !== true ? opt.dir : '.phased-org'));
const text = (k) => (opt[k] === undefined || opt[k] === true ? '' : String(opt[k]).trim());

const commands = {
  help() { console.log(HELP); },

  init() {
    const made = create(dir, 'org.md', fill(tpl('org.md'), {
      ORG_NAME: given(opt.name), HUMAN: given(opt.human), DATE: today(), MISSION: given(opt.mission),
      O_HARNESS: given(opt.harness), O_PROVIDER: given(opt.provider), O_MODEL: given(opt.model),
      MAX_ACTIVE_TEAMS: given(opt['max-teams']), MAX_WORKERS: given(opt['max-workers']), WAKE_BUDGET: given(opt.budget),
    }), !!opt.force);
    create(dir, 'approvals.md', tpl('approvals.md'), false);
    create(dir, path.join('log', 'activations.md'), tpl('activation-log.md'), false);
    for (const d of ['routes', 'phases', 'teams']) fs.mkdirSync(path.join(dir, d), { recursive: true });
    if (made) console.log(`\nOrg folder at ${dir}. It is not usable until the human confirms it (confirm).`);
  },

  'add-route'() {
    const id = pos[1];
    if (!okId(id)) usage('Route id must be kebab-case, e.g. judge-seat.');
    need(dir);
    create(dir, path.join('routes', `${id}.md`), fill(tpl('route.md'), {
      ROUTE_ID: id, HARNESS: given(opt.harness), PROVIDER: given(opt.provider), MODEL: given(opt.model),
      PURPOSE: given(opt.purpose), DISPATCH: text('dispatch'),
    }), !!opt.force);
  },

  'add-phase'() {
    const id = pos[1];
    if (!okId(id)) usage('Phase id must be kebab-case, e.g. explore.');
    const s = need(dir);
    create(dir, path.join('phases', `${id}.md`), fill(tpl('phase-plan.md'), {
      PHASE: id, ORDER: text('order') || String(s.phases.length + 1), JUDGE: given(opt.judge), RETRIES: given(opt.retries),
      GATE_BEFORE: opt['gate-before'] ? 'true' : 'false', GATE_AFTER: opt['gate-after'] ? 'true' : 'false',
      GOAL: text('goal') || '(not given)', EXIT: given(opt.exit),
    }), !!opt.force);
  },

  'add-team'() {
    const id = pos[1];
    if (!okId(id)) usage('Team id must be kebab-case, e.g. proof-team.');
    need(dir);
    if (fs.existsSync(charterPath(dir, id))) {
      refuse(`team ${id} already exists.`, `change a value with "set team/${id} key=value", or edit its charter. Its history is kept.`);
    }
    if (opt.kind !== undefined && !KINDS.includes(String(opt.kind))) usage(`--kind must be one of: ${KINDS.join(', ')}.`);
    const phases = (text('phases') || text('phase')).split(',').map((p) => p.trim()).filter(Boolean);
    const scope = [text('in') && `In: ${text('in')}`, text('out') && `Out: ${text('out')}`].filter(Boolean).join('\n');
    const vars = {
      TEAM_ID: id, TEAM_NAME: text('name') || id, KIND: given(opt.kind), PHASES: phases.join(', '),
      ROUTE: given(opt.route), SIZE: text('size') || '1', INDEPENDENCE: opt.coupled ? 'coupled' : 'isolated',
      PURPOSE: given(opt.purpose), SCOPE: scope || '(not given)', ROLES: text('roles') || '(not given)',
    };
    const base = path.join('teams', id);
    create(dir, path.join(base, 'charter.md'), fill(tpl('team-charter.md'), vars), false);
    create(dir, path.join(base, 'checkpoint.md'), fill(tpl('checkpoint.md'), vars), false);
    create(dir, path.join(base, 'outbox.md'), `# Outbox: ${id}\n\nOne entry per wake, newest last.\n\n`, false);
  },

  set() {
    const target = pos[1] || '';
    const pairs = pos.slice(2);
    need(dir);
    const m = /^(org|route|team|phase)(?:\/([a-z0-9-]+))?$/.exec(target);
    if (!m || (m[1] !== 'org' && !m[2]) || !pairs.length) usage('Use: set <org|route/<id>|team/<id>|phase/<id>> key=value ...');
    const file = { org: path.join(dir, 'org.md'), route: path.join(dir, 'routes', `${m[2]}.md`),
      team: charterPath(dir, m[2] || ''), phase: path.join(dir, 'phases', `${m[2]}.md`) }[m[1]];
    const old = read(file);
    if (old === null) refuse(`${target} does not exist.`);
    const known = front(old);
    const updates = {};
    for (const p of pairs) {
      const i = p.indexOf('=');
      if (i < 1) usage(`"${p}" is not key=value.`);
      const k = p.slice(0, i);
      if (LOCKED.has(k)) refuse(`${k} is state, not a setting.`, 'use confirm, phase, wake, sleep or retire.');
      if (!(k in known)) refuse(`${target} has no "${k}". Its keys: ${Object.keys(known).filter((x) => !LOCKED.has(x)).join(', ')}.`, 'longer text (mission, purpose, scope, exit gate) is edited in the file itself.');
      updates[k] = p.slice(i + 1);
    }
    fs.writeFileSync(file, setFront(old, updates));
    appendLog(dir, 'charter', target, Object.entries(updates).map(([k, v]) => `${k}=${v}`).join(', '));
    const after = load(dir);
    console.log(`set ${target}: ${Object.keys(updates).join(', ')}`);
    if (String(after.org.defined) === 'true' && after.org.confirmed_fingerprint !== fingerprint(after)) {
      console.log('This changed the definition the human confirmed. Read the change back to them, then confirm again.');
    }
  },

  retire() {
    const s = need(dir);
    const t = s.teams.find((x) => x.id === pos[1]);
    if (!t) refuse(`no team "${pos[1] || ''}".`);
    if (t.state === 'active') refuse(`team ${t.id} is awake.`, `sleep ${t.id} first.`);
    if (!text('said')) refuse('retiring a team is the human\'s decision.', 'ask them, then pass their reply with --said.');
    updateCharter(dir, t.id, { state: 'retired' });
    appendLog(dir, 'retire', t.id, `human said: ${text('said')}`);
    console.log(`retired ${t.id}. Its folder is kept. The definition changed, so confirm again before the next wake.`);
  },

  confirm() {
    const s = need(dir);
    const here = text('here').toLowerCase();
    if (!['yes', 'no'].includes(here)) usage('confirm needs --here yes or --here no: whether this session is the orchestrator seat.');
    if (!text('said')) refuse('confirm records what the human answered.', 'show them "status", ask, then pass their reply with --said.');
    const p = problems(s);
    if (p.def.length) {
      refuse(`the org is not fully defined:\n${p.def.map((x) => `- ${x}`).join('\n')}`, 'ask the human for each of these. Do not fill them in.');
    }
    const key = here === 'yes' ? crypto.randomBytes(4).toString('hex') : '';
    updateOrg(dir, {
      defined: 'true', confirmed: today(), confirmed_fingerprint: fingerprint(s),
      orchestrator_here: here === 'yes' ? 'true' : 'false', session_key_hash: key ? sha(key) : '',
    });
    appendLog(dir, 'confirm', 'org', `orchestrator here: ${here}; human said: ${text('said')}`);
    if (key) {
      console.log(`Confirmed. Session key: ${key}`);
      console.log('Pass it to wake with --key. It belongs to this session; a later session asks the human again.');
    } else {
      console.log('Saved. This session is not the orchestrator seat: wake no one and do none of the org\'s work from here.');
    }
  },

  status() {
    const s = need(dir);
    const p = problems(s);
    const o = s.org;
    const ap = o.active_phase && o.active_phase !== 'none' ? o.active_phase : null;
    const phase = s.phases.find((x) => x.id === ap);
    const candidates = ap ? s.teams.filter((t) => t.state === 'dormant' && t.phases.includes(ap)).map((t) => t.id) : [];
    // Worth the human's attention at confirm, but legitimate, so not a problem.
    const notes = s.phases.filter((x) => !s.teams.some((t) => t.state !== 'retired' && t.kind !== 'judge' && t.phases.includes(x.id)))
      .map((x) => `no team produces work in phase ${x.id}, so the orchestrator seat or the human does it`);
    if (opt.json) {
      console.log(JSON.stringify({
        org: o.name, human: o.human, defined: String(o.defined) === 'true', confirmed: o.confirmed || '',
        orchestrator_here: String(o.orchestrator_here) === 'true',
        orchestrator: { harness: o.orchestrator_harness, provider: o.orchestrator_provider, model: o.orchestrator_model },
        active_phase: ap, retries: phase ? { rejections: backtracks(s, ap), allowed: Number(phase.max_retries) } : null,
        caps: { teams: s.active.length, maxTeams: s.maxTeams, workers: s.workers, maxWorkers: s.maxWorkers, wake_budget: o.wake_budget },
        routes: s.routes, phases: s.phases, candidates,
        teams: s.teams.map(({ purpose, scope, roles, ...t }) => t),
        open_approvals: s.approvals.length, notes, problems: p.all,
      }, null, 2));
    } else {
      console.log(`Org: ${show(o.name)}   Human: ${show(o.human)}   Confirmed: ${String(o.defined) === 'true' ? o.confirmed : 'no'}`);
      console.log(`Mission: ${show(oneLine(s.mission))}`);
      console.log(`Orchestrator: ${show(o.orchestrator_harness)} / ${show(o.orchestrator_provider)} / ${show(o.orchestrator_model)}   This session: ${String(o.orchestrator_here) === 'true' ? 'yes' : 'no'}`);
      console.log(`Caps: teams ${s.active.length}/${s.maxTeams ?? 'UNSET'}, workers ${s.workers}/${s.maxWorkers ?? 'UNSET'}, per wake: ${show(o.wake_budget)}`);
      console.log(s.routes.length ? 'Routes:' : 'Routes: none');
      for (const r of s.routes) console.log(`  ${r.id}: ${show(r.harness)} / ${show(r.provider)} / ${show(r.model)}`);
      console.log(s.phases.length ? 'Phases:' : 'Phases: none');
      for (const x of s.phases) {
        const gates = [x.gate_before && 'human gate before', x.gate_after && 'human gate after'].filter(Boolean).join(', ');
        console.log(`  ${x.id === ap ? '>' : ' '} ${x.id}: judge ${show(x.judge)}, retries allowed ${show(x.max_retries)}${x.id === ap ? `, rejected ${backtracks(s, ap)} so far` : ''}${gates ? `, ${gates}` : ''}`);
        if (x.id === ap || opt.full) console.log(`      gate: ${show(oneLine(x.exit))}`);
      }
      console.log(s.teams.length ? 'Teams:' : 'Teams: none');
      const w = Math.max(4, ...s.teams.map((t) => t.id.length));
      for (const t of s.teams) {
        console.log(`  ${t.id.padEnd(w)}  ${t.state.padEnd(7)}  ${show(t.kind).padEnd(8)}  route ${show(t.route)}  size ${t.size}  phases ${t.phases.join(',') || 'UNSET'}  wakes ${t.wakes}`);
        if (opt.full && t.state !== 'retired') {
          console.log(`      purpose: ${show(oneLine(t.purpose))}`);
          if (!isUnset(t.scope)) console.log(`      scope: ${oneLine(t.scope)}`);
          if (t.size > 1) console.log(`      workers: ${t.independence === 'coupled' ? 'share notes' : 'work independently'}`);
        }
      }
      for (const n of notes) console.log(`Note: ${n}`);
      if (ap) console.log(`Dormant teams that serve ${ap}: ${candidates.join(', ') || 'none'}`);
      else if (s.phases.length) console.log('No active phase. Start one with: phase <id> --because "..."');
      if (s.approvals.length) { console.log('Waiting on the human:'); s.approvals.forEach((l) => console.log(`  ${l.trim()}`)); }
      if (s.log.length) { console.log('Last log lines:'); s.log.slice(-3).forEach((e) => console.log(`  ${e.raw}`)); }
      if (p.all.length) {
        console.log('Problems:');
        p.all.forEach((x) => console.log(`  - ${x}`));
        if (p.def.length || p.conf.length) console.log('  Definition and confirmation problems go to the human. Do not fill them in.');
      }
    }
    if (opt.check && p.all.length) process.exit(1);
  },

  phase() {
    const s = need(dir);
    const target = s.phases.find((x) => x.id === pos[1]);
    if (!target) refuse(`no phase "${pos[1] || ''}". Phases: ${s.phases.map((x) => x.id).join(', ') || 'none'}.`);
    if (!text('because')) refuse('a phase change needs a reason.', 'pass --because with what met the exit gate, or why this phase starts now.');
    if (s.active.length) refuse(`teams still awake: ${s.active.map((t) => t.id).join(', ')}.`, 'sleep them first, so each leaves a checkpoint.');
    const cur = s.phases.find((x) => x.id === s.org.active_phase);
    const gated = target.gate_before || (cur && cur.id !== target.id && cur.gate_after);
    if (gated && !text('approved')) {
      refuse(`a human gate sits between ${cur ? cur.id : 'the start'} and ${target.id}.`, 'ask the human, then pass their reply with --approved.');
    }
    updateOrg(dir, { active_phase: target.id });
    appendLog(dir, 'phase', target.id, `${text('because')}${text('approved') ? `; human approved: ${text('approved')}` : ''}`);
    const serve = s.teams.filter((t) => t.state === 'dormant' && t.phases.includes(target.id)).map((t) => t.id);
    console.log(`Active phase: ${target.id}`);
    console.log(`Gate: ${oneLine(target.exit)}`);
    console.log(`Judge: ${show(target.judge)}   Retries allowed: ${show(target.max_retries)}`);
    console.log(`Dormant teams that serve it: ${serve.join(', ') || 'none'}`);
  },

  wake() {
    const s = need(dir);
    const p = problems(s);
    const id = pos[1];
    const t = s.teams.find((x) => x.id === id);
    if (p.def.length) refuse(`the org is not fully defined:\n${p.def.map((x) => `- ${x}`).join('\n')}`, 'ask the human for each of these. Do not fill them in.');
    if (p.conf.length) refuse(`${p.conf.join('; ')}.`, 'show the human "status", ask them, then run confirm.');
    if (!text('key') || sha(text('key')) !== s.org.session_key_hash) {
      refuse('no valid session key, so this session has not confirmed the org with the human.', 'show them "status", ask whether to run it as written, then run confirm and use the key it prints.');
    }
    if (!t) refuse(`no team "${id || ''}". Teams: ${s.teams.map((x) => x.id).join(', ') || 'none'}.`);
    if (t.state !== 'dormant') refuse(`team ${id} is ${t.state}.`, t.state === 'active' ? `sleep ${id} before waking it again.` : 'a retired team stays retired unless the human adds it back.');
    const ap = s.org.active_phase;
    const phase = s.phases.find((x) => x.id === ap);
    if (!phase) refuse('no phase is active.', 'start one with: phase <id> --because "..."');
    if (!t.phases.includes(ap)) refuse(`team ${id} serves ${t.phases.join(', ')}, and the active phase is ${ap}.`, 'wake a team that serves this phase, or change phase once its gate is met.');
    if (s.active.length + 1 > s.maxTeams) refuse(`max_active_teams is ${s.maxTeams} and ${s.active.map((x) => x.id).join(', ')} ${s.active.length === 1 ? 'is' : 'are'} awake.`, 'sleep a team first. Only the human raises a cap.');
    if (s.workers + t.size > s.maxWorkers) refuse(`waking ${id} (size ${t.size}) would make ${s.workers + t.size} workers and max_workers_total is ${s.maxWorkers}.`, 'sleep a team first. Only the human raises a cap.');
    const used = backtracks(s, ap);
    if (used > Number(phase.max_retries)) refuse(`phase ${ap} is out of retries: rejected ${used} times, ${phase.max_retries} ${Number(phase.max_retries) === 1 ? 'retry' : 'retries'} allowed.`, 'tell the human what was tried and what the judge rejected, and ask how to go on.');

    let task = text('task');
    if (text('task-file')) task = (read(path.resolve(text('task-file'))) || '').trim();
    if (!task) refuse('a wake needs a task.', 'pass --task "the outcome wanted, inputs by path" or --task-file <path>.');

    const isJudge = t.kind === 'judge';
    const subject = text('subject');
    if (isJudge) {
      const sub = s.teams.find((x) => x.id === subject);
      if (!sub || sub.id === id) refuse('a judge wake needs --subject <the team whose work it judges>, and a team never judges itself.');
      if (sub.state === 'active') refuse(`team ${subject} is still awake.`, `sleep ${subject} first, so the judge reads a finished entry.`);
    }
    const reads = text('reads').split(',').map((x) => x.trim()).filter(Boolean);
    for (const r of reads) if (!s.teams.some((x) => x.id === r)) refuse(`--reads names "${r}", which is not a team.`);

    const base = path.join(dir, 'teams', id);
    if (text('restore')) {
      const old = read(path.join(base, 'history', `checkpoint-${text('restore')}.md`));
      if (old === null) refuse(`no saved checkpoint for wake ${text('restore')} of ${id}.`, `saved ones are in teams/${id}/history/.`);
      fs.writeFileSync(path.join(base, 'checkpoint.md'), old);
    }
    const wakeN = t.wakes + 1;
    const route = s.routes.find((r) => r.id === t.route);
    const readList = [];
    if (!isJudge) {
      readList.push(wakeN === 1 && !text('restore')
        ? `- \`teams/${id}/checkpoint.md\` is still empty: this is the team's first wake.`
        : `- \`teams/${id}/checkpoint.md\`: what the last worker on this team left for you.`);
      for (const r of reads) readList.push(`- \`teams/${r}/outbox.md\`, newest entry only: the ${r} team's finding.`);
      readList.push('- Any file the task names.');
    }
    let teamNote = '';
    if (t.size > 1) {
      teamNote = t.independence === 'coupled'
        ? `This wake has ${t.size} workers, all started from this brief. Keep shared working notes in \`teams/${id}/board.md\` and read it as you go.`
        : `This wake has ${t.size} workers, all started from this brief and working independently. Do not read the other workers' notes or entries before you have written your own.`;
    }
    const scope = isUnset(t.scope) ? '' : t.scope;
    const roles = isUnset(t.roles) ? '' : `Roles: ${t.roles}`;
    const vars = {
      TEAM_ID: id, TEAM_NAME: t.name, WAKE_N: wakeN, DATE: today(), ORG_DIR: dir, PHASE: ap, TASK: task,
      EXIT_GATE: phase.exit, PURPOSE: t.purpose, SCOPE: scope, ROLES: roles, TEAM_NOTE: teamNote,
      READS: readList.join('\n'), BUDGET: s.org.wake_budget, SUBJECT: subject,
    };
    const body = fill(tpl(isJudge ? 'judge-brief.md' : 'worker-brief.md'), { HANDOFF: tpl(isJudge ? 'verdict.md' : 'handoff.md').trim() });
    fs.writeFileSync(path.join(base, 'brief.md'), `${fill(body, vars).replace(/\n{3,}/g, '\n\n').trim()}\n`);

    updateCharter(dir, id, {
      state: 'active', wakes: wakeN, last_woken: stamp(), wake_reason: oneLine(task).slice(0, 120), judging: isJudge ? subject : '',
      outbox_entries: entries(read(path.join(base, 'outbox.md'))).length,
      checkpoint_at_wake: sha(read(path.join(base, 'checkpoint.md')) || '').slice(0, 16),
    });
    appendLog(dir, 'wake', id, `phase ${ap}; route ${t.route}; wake ${wakeN}${isJudge ? `; judging ${subject}` : ''}; ${oneLine(task).slice(0, 80)}`);

    console.log(`Woke ${id} (wake ${wakeN}) for phase ${ap}.`);
    console.log(`Route ${route.id}: harness ${route.harness} / provider ${route.provider} / model ${route.model}`);
    console.log(`How to start it: ${isUnset(route.dispatch) ? 'not recorded. If you cannot start this route from here, ask the human.' : route.dispatch}`);
    console.log(`Workers to start: ${t.size}`);
    console.log(`Prompt for each, with nothing added: Read ${path.join(base, 'brief.md')} and do exactly what it says.`);
    console.log(`When ${t.size > 1 ? 'they reply' : 'it replies'}: sleep ${id}`);
  },

  sleep() {
    const s = need(dir);
    const id = pos[1];
    const t = s.teams.find((x) => x.id === id);
    if (!t) refuse(`no team "${id || ''}".`);
    if (t.state !== 'active') refuse(`team ${id} is ${t.state}, not awake.`);
    const base = path.join(dir, 'teams', id);
    const all = entries(read(path.join(base, 'outbox.md')));
    const fresh = all.slice(t.outbox_entries);
    const cp = read(path.join(base, 'checkpoint.md')) || '';
    const cpChanged = sha(cp).slice(0, 16) !== t.checkpoint_at_wake;
    const missing = [!fresh.length && 'an outbox entry', !cpChanged && 'an updated checkpoint'].filter(Boolean);
    if (missing.length && !opt.force) {
      refuse(`this wake of ${id} ended without ${missing.join(' or ')}.`,
        'start one fresh worker with the same prompt. If the worker is gone for good, run: sleep '
        + `${id} --force --reason "what happened", and tell the human.`);
    }
    if (opt.force && !text('reason')) refuse('--force needs --reason, which goes in the log.');
    fs.mkdirSync(path.join(base, 'history'), { recursive: true });
    fs.writeFileSync(path.join(base, 'history', `checkpoint-${t.wakes}.md`), cp);
    updateCharter(dir, id, { state: 'dormant', wake_reason: '', judging: '' });
    appendLog(dir, 'sleep', id, opt.force ? `forced: ${text('reason')}` : `wake ${t.wakes}; ${fresh.length} outbox ${fresh.length === 1 ? 'entry' : 'entries'}`);
    console.log(`${id} is asleep. Checkpoint saved as history/checkpoint-${t.wakes}.md.`);
    if (fresh.length) console.log(`\n${fresh.map((e) => e.trim()).join('\n\n')}\n`);
    const phase = s.phases.find((x) => x.id === s.org.active_phase);
    if (!phase || !fresh.length) return;
    if (t.kind === 'judge') {
      const verdict = /^Verdict:\s*(ACCEPT|REJECT)/im.exec(fresh[fresh.length - 1]);
      const sub = t.judging || 'the producing team';
      if (verdict && verdict[1].toUpperCase() === 'ACCEPT') console.log(`Next: if the gate for ${phase.id} is now met, move on with: phase <id> --because "..."`);
      else if (verdict) console.log(`Next: backtrack --reason "<the failed criterion>", then wake ${sub} with the judge's smallest fix as the task.`);
      else console.log('Next: the entry has no Verdict line. Wake the judge again and ask for ACCEPT or REJECT.');
    } else if (phase.judge === 'human') {
      console.log(`Next: when the work for ${phase.id} is ready for its gate, show the human this entry. They judge this phase.`);
    } else {
      console.log(`Next: when the work for ${phase.id} is ready for its gate: wake ${phase.judge} --subject ${id}`);
    }
  },

  backtrack() {
    const s = need(dir);
    const ap = s.org.active_phase;
    const phase = s.phases.find((x) => x.id === ap);
    if (!phase) refuse('no phase is active.');
    if (!text('reason')) refuse('a backtrack needs --reason: the criterion the judge said was not met.');
    appendLog(dir, 'backtrack', ap, text('reason'));
    const used = backtracks(load(dir), ap);
    const max = Number(phase.max_retries);
    console.log(`Rejection ${used} in phase ${ap}. Retries allowed: ${max}.`);
    if (used > max) console.log('The retries are used up. Tell the human what was tried and what was rejected, and ask how to go on.');
    else console.log('Wake the producing team again with the judge\'s smallest fix as the task. Add --restore N to start from an earlier saved checkpoint.');
  },

  outbox() {
    need(dir);
    const all = entries(read(path.join(dir, 'teams', pos[1] || '', 'outbox.md')));
    if (!all.length) { console.log(`No outbox entries for ${pos[1] || '(no team given)'}.`); return; }
    console.log(all[all.length - 1].trim());
  },

  log() {
    need(dir);
    const [, event, subject, ...rest] = pos;
    if (!LOG_EVENTS.includes(event) || !subject || !rest.length) usage(`Use: log <${LOG_EVENTS.join('|')}> <subject> "detail"`);
    appendLog(dir, event, subject, rest.join(' '));
    console.log('logged');
  },
};

if (!cmd) { console.log(HELP); process.exit(0); }
if (!commands[cmd]) usage(`Unknown command "${cmd}".`);
commands[cmd]();
