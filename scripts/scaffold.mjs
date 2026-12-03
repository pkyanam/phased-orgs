#!/usr/bin/env node
// Creates the phased-org folder and files from templates. Never overwrites
// existing files unless --force. Dependency free. Node 18+.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const tpl = path.join(here, '..', 'assets', 'templates');

function parse(argv) {
  const pos = [];
  const opt = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) opt[k] = true;
      else { opt[k] = next; i++; }
    } else pos.push(a);
  }
  return { pos, opt };
}

const { pos, opt } = parse(process.argv.slice(2));
const cmd = pos[0];
const dir = path.resolve(String(opt.dir || '.phased-org'));
const date = new Date().toISOString().slice(0, 10);

function usage() {
  console.log(`Usage:
  node scaffold.mjs init [--dir .phased-org] [--name "Org name"] [--human "Name"] [--budget "limit"] [--force]
  node scaffold.mjs add-team <id> [--phase <phase>] [--kind explore|build|prove|judge|ops|research|other] [--name "Team name"] [--dir ...]
  node scaffold.mjs add-phase <id> [--dir ...]
Creates files only. Existing files are kept unless --force is given.`);
}

function fill(text, vars) {
  return text.replace(/\{\{(\w+)\}\}/g, (_, k) => (k in vars ? vars[k] : `{{${k}}}`));
}

function write(file, content, force) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (fs.existsSync(file) && !force) {
    console.log(`kept    ${path.relative(process.cwd(), file)}`);
    return;
  }
  fs.writeFileSync(file, content);
  console.log(`created ${path.relative(process.cwd(), file)}`);
}

function readTpl(name) {
  return fs.readFileSync(path.join(tpl, name), 'utf8');
}

const okId = (s) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s || '');

if (cmd === 'init') {
  const vars = {
    ORG_NAME: String(opt.name || 'My org'),
    HUMAN: String(opt.human || 'the human'),
    DATE: date,
    WAKE_BUDGET: String(opt.budget || 'a limit the human sets'),
  };
  write(path.join(dir, 'org.md'), fill(readTpl('org.md'), vars), !!opt.force);
  write(path.join(dir, 'approvals.md'), readTpl('approvals.md'), !!opt.force);
  write(path.join(dir, 'log', 'activations.md'), readTpl('activation-log.md'), !!opt.force);
  fs.mkdirSync(path.join(dir, 'teams'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'phases'), { recursive: true });
  console.log(`\nOrg ready at ${dir}. Next: edit org.md, then add phases and teams.`);
} else if (cmd === 'add-team') {
  const id = pos[1];
  if (!okId(id)) { console.error('Team id must be kebab-case, e.g. proof-team'); process.exit(2); }
  if (!fs.existsSync(path.join(dir, 'org.md'))) { console.error(`No org at ${dir}. Run init first.`); process.exit(2); }
  const vars = {
    TEAM_ID: id,
    TEAM_NAME: String(opt.name || id),
    PHASE: String(opt.phase || 'none'),
    KIND: String(opt.kind || 'other'),
  };
  const base = path.join(dir, 'teams', id);
  write(path.join(base, 'charter.md'), fill(readTpl('team-charter.md'), vars), !!opt.force);
  write(path.join(base, 'checkpoint.md'), fill(readTpl('checkpoint.md'), vars), !!opt.force);
  write(path.join(base, 'outbox.md'), `# Outbox: ${id}\n\nEntries use the handoff format. Newest last.\n\n`, !!opt.force);
} else if (cmd === 'add-phase') {
  const id = pos[1];
  if (!okId(id)) { console.error('Phase id must be kebab-case, e.g. explore'); process.exit(2); }
  if (!fs.existsSync(path.join(dir, 'org.md'))) { console.error(`No org at ${dir}. Run init first.`); process.exit(2); }
  write(path.join(dir, 'phases', `${id}.md`), fill(readTpl('phase-plan.md'), { PHASE: id }), !!opt.force);
} else {
  usage();
  process.exit(cmd ? 2 : 0);
}
