#!/usr/bin/env node
// Read only. Prints which teams are awake and checks that the org is defined.
// Usage: node status.mjs [--dir .phased-org] [--check] [--json]
// --check exits 1 when a rule is broken. Dependency free. Node 18+.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d; };
const dir = path.resolve(val('dir', '.phased-org'));

function front(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const out = {};
  if (!m) return out;
  for (const line of m[1].split(/\r?\n/)) {
    const k = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (!k) continue;
    let v = k[2].trim();
    if (v.startsWith('[') && v.endsWith(']')) {
      v = v.slice(1, -1).split(',').map((s) => s.trim()).filter(Boolean);
    }
    out[k[1]] = v;
  }
  return out;
}

function isUnset(v) {
  if (v === undefined || v === null) return true;
  const s = String(v).trim();
  if (!s) return true;
  if (/^\{\{.*\}\}$/.test(s) || /^\(.*\)$/.test(s)) return true;
  return /^(unset|default|current|same as me|optional|tbd|todo|none yet)$/i.test(s);
}

function section(text, heading) {
  const re = new RegExp(`^## ${heading}\\s*$`, 'm');
  const m = re.exec(text);
  if (!m) return '';
  const rest = text.slice(m.index + m[0].length);
  const next = rest.search(/^## /m);
  return (next === -1 ? rest : rest.slice(0, next)).trim();
}

const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };

const orgText = read(path.join(dir, 'org.md'));
if (orgText === null) {
  console.error(`No org found at ${dir}. The org is not defined. Interview the human before creating one.`);
  process.exit(2);
}
const org = front(orgText);

function capNumber(v) {
  if (isUnset(v)) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
const maxTeams = capNumber(org.max_active_teams);
const maxWorkers = capNumber(org.max_workers_total);

const routesDir = path.join(dir, 'routes');
const routes = [];
if (fs.existsSync(routesDir)) {
  for (const name of fs.readdirSync(routesDir).sort()) {
    if (!name.endsWith('.md')) continue;
    const text = read(path.join(routesDir, name));
    if (text === null) continue;
    const f = front(text);
    routes.push({
      id: f.id || name.replace(/\.md$/, ''),
      file: name.replace(/\.md$/, ''),
      harness: f.harness || '',
      provider: f.provider || '',
      model: f.model || '',
      purpose: f.purpose || '',
    });
  }
}
const routeById = new Map(routes.map((r) => [r.id, r]));

const teamsDir = path.join(dir, 'teams');
const teams = [];
if (fs.existsSync(teamsDir)) {
  for (const id of fs.readdirSync(teamsDir).sort()) {
    const t = read(path.join(teamsDir, id, 'charter.md'));
    if (t === null) continue;
    const f = front(t);
    teams.push({
      id,
      state: f.state || 'unknown',
      phase: f.phase || '',
      kind: f.kind || '',
      size: Number(f.size || 1),
      route: f.route || '',
      independence: f.independence || '',
      wake_reason: f.wake_reason || '',
      exit_criteria: f.exit_criteria || '',
      last_woken: f.last_woken || '',
    });
  }
}

const phasesDir = path.join(dir, 'phases');
const phases = fs.existsSync(phasesDir)
  ? fs.readdirSync(phasesDir).filter((n) => n.endsWith('.md')).map((n) => n.replace(/\.md$/, '')).sort()
  : [];

const active = teams.filter((t) => t.state === 'active');
const workers = active.reduce((a, t) => a + (Number.isFinite(t.size) ? t.size : 1), 0);
const approvalsText = read(path.join(dir, 'approvals.md')) || '';
const openApprovals = approvalsText.split(/\r?\n/).filter((l) => /^\s*-\s*\[ \]/.test(l));
const logText = read(path.join(dir, 'log', 'activations.md')) || '';
const logLines = logText.split(/\r?\n/).filter((l) => /^\d{4}-\d{2}-\d{2}\s*\|/.test(l));

const problems = [];
const mission = section(orgText, 'Mission');
if (isUnset(org.name)) problems.push('name is not set');
if (isUnset(org.human)) problems.push('human is not set');
if (!mission || isUnset(mission) || /^unset\b/i.test(mission)) problems.push('mission is not set');
if (String(org.defined) !== 'true') problems.push('org is not defined (defined is not true). Interview the human. Do not fill this in yourself.');
if (String(org.orchestrator_here) !== 'true') problems.push('this session is not confirmed as the orchestrator seat');
for (const key of ['orchestrator_harness', 'orchestrator_provider', 'orchestrator_model']) {
  if (isUnset(org[key])) problems.push(`${key} is not set`);
}
if (maxTeams === null) problems.push('max_active_teams is not set');
if (maxWorkers === null) problems.push('max_workers_total is not set');
if (isUnset(org.wake_budget)) problems.push('wake_budget is not set');
if (maxTeams !== null && active.length > maxTeams) problems.push(`active teams ${active.length} exceeds max_active_teams ${maxTeams}`);
if (maxWorkers !== null && workers > maxWorkers) problems.push(`workers ${workers} exceeds max_workers_total ${maxWorkers}`);

for (const r of routes) {
  for (const key of ['harness', 'provider', 'model']) {
    if (isUnset(r[key])) problems.push(`route ${r.id}: ${key} is not set`);
  }
}
for (const t of teams) {
  if (!['dormant', 'active', 'retired'].includes(t.state)) problems.push(`${t.id}: unknown state "${t.state}"`);
  if (t.state !== 'retired') {
    if (isUnset(t.route)) problems.push(`${t.id}: route is not set`);
    else if (!routeById.has(t.route)) problems.push(`${t.id}: route "${t.route}" does not match a file in routes/`);
    else {
      const r = routeById.get(t.route);
      if (isUnset(r.harness) || isUnset(r.provider) || isUnset(r.model)) {
        problems.push(`${t.id}: route "${t.route}" is incomplete`);
      }
    }
  }
  if (t.state === 'active') {
    if (!t.phase || t.phase === 'none' || isUnset(t.phase)) problems.push(`${t.id}: active without a phase`);
    if (!t.wake_reason) problems.push(`${t.id}: active without wake_reason`);
    if (!t.exit_criteria || t.exit_criteria.startsWith('(')) problems.push(`${t.id}: active without exit_criteria`);
    if (org.active_phase && org.active_phase !== 'none' && t.phase && t.phase !== org.active_phase) {
      problems.push(`${t.id}: phase "${t.phase}" is not the active phase "${org.active_phase}"`);
    }
  }
}
const judges = teams.filter((t) => t.kind === 'judge' && t.state !== 'retired');
const producers = active.filter((t) => ['build', 'prove', 'explore'].includes(t.kind));
if (producers.length && !judges.length) problems.push('producer teams exist but no judge team is defined (the human must judge)');

const show = (v) => (isUnset(v) ? 'UNSET' : String(v));

if (flag('json')) {
  console.log(JSON.stringify({
    org: org.name,
    defined: String(org.defined) === 'true',
    orchestrator_here: String(org.orchestrator_here) === 'true',
    orchestrator: {
      harness: org.orchestrator_harness || '',
      provider: org.orchestrator_provider || '',
      model: org.orchestrator_model || '',
    },
    active_phase: org.active_phase,
    caps: { maxTeams, maxWorkers },
    active: active.map((t) => t.id),
    workers,
    routes,
    teams,
    phases,
    open_approvals: openApprovals.length,
    problems,
  }, null, 2));
} else {
  console.log(`Org: ${show(org.name)}   Human: ${show(org.human)}   Defined: ${String(org.defined) === 'true'}`);
  console.log(`Orchestrator: ${show(org.orchestrator_harness)} / ${show(org.orchestrator_provider)} / ${show(org.orchestrator_model)}   This session: ${String(org.orchestrator_here) === 'true'}`);
  console.log(`Active phase: ${org.active_phase || 'none'}   Phases: ${phases.join(', ') || 'none'}`);
  console.log(`Caps: teams ${active.length}/${maxTeams === null ? 'UNSET' : maxTeams}, workers ${workers}/${maxWorkers === null ? 'UNSET' : maxWorkers}`);
  console.log(`Open approvals: ${openApprovals.length}`);
  console.log('');
  if (!routes.length) console.log('No routes yet.');
  else {
    console.log('ROUTES');
    for (const r of routes) console.log(`- ${r.id}: ${show(r.harness)} / ${show(r.provider)} / ${show(r.model)}`);
    console.log('');
  }
  if (!teams.length) console.log('No teams yet.');
  else {
    const w = Math.max(4, ...teams.map((t) => t.id.length));
    console.log(`${'TEAM'.padEnd(w)}  STATE    PHASE        KIND      ROUTE      SIZE  LAST WOKEN`);
    for (const t of teams) {
      console.log(`${t.id.padEnd(w)}  ${String(t.state).padEnd(8)} ${String(t.phase).padEnd(12)} ${String(t.kind).padEnd(9)} ${show(t.route).padEnd(10)} ${String(t.size).padEnd(5)} ${t.last_woken}`);
    }
  }
  if (openApprovals.length) { console.log('\nWaiting on human:'); openApprovals.forEach((l) => console.log(l.trim())); }
  if (logLines.length) { console.log('\nRecent log:'); logLines.slice(-5).forEach((l) => console.log(l)); }
  if (problems.length) { console.log('\nProblems:'); problems.forEach((p) => console.log(`- ${p}`)); }
}
if (flag('check') && problems.length) process.exit(1);
