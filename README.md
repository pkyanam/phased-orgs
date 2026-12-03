# phased-orgs

An agent skill that lets an orchestrator and its human run on-demand **phased orgs**. Teams are durable charters. They stay dormant until a phase needs them. The orchestrator wakes the fewest teams that can finish the phase, collects their findings, has an independent judge check them, writes a checkpoint, and puts them back to sleep. The human is asked only at gates.

Everything the org remembers is plain Markdown in `.phased-org/`, so another model or computer can pick the work up. Workers exist only while a team is awake. When the team sleeps, the workers go away and the charter, memory, and ledger stay.

## Install

Requires Node.js 22.20 or later for the `skills` CLI. The helper scripts need only Node.js 18+ and no packages. The skill itself is plain Markdown and works with any agent that reads the [Agent Skills format](https://agentskills.io).

`SKILL.md` sits at the repository root, which is a location the skills CLI discovers with no extra config. The frontmatter `name` is `phased-orgs`.

```bash
npx skills add pkyanam/phased-orgs
```

Useful flags (see `npx skills add --help`):

```bash
npx skills add pkyanam/phased-orgs --skill phased-orgs
npx skills add pkyanam/phased-orgs -g                       # global, all projects
npx skills add pkyanam/phased-orgs -a claude-code -a cursor # pick agents
npx skills add pkyanam/phased-orgs --copy                   # copy instead of symlink
npx skills add pkyanam/phased-orgs --list                   # list what it finds, install nothing
```

From a local checkout:

```bash
npx skills add ./phased-orgs
```

### Manual install (no CLI)

Copy this folder into your agent's skills directory. Do not rename it. The folder name must match `name:` in `SKILL.md`.

| Agent | Project folder | Global folder |
|---|---|---|
| Claude Code | `.claude/skills/` | `~/.claude/skills/` |
| Cursor | `.agents/skills/` | `~/.cursor/skills/` |
| Codex and others on the Agent Skills layout | `.agents/skills/` | `~/.agents/skills/` |

The full table lives in the [skills CLI docs](https://github.com/vercel-labs/skills/blob/main/docs/agents.md).

## Use it

Ask in plain language, or name the skill:

```
Use the phased-orgs skill: set up a phased org for shipping the billing rewrite. Phases are explore, build, and check. I am the human approver.
```

The agent should create `.phased-org/`, keep most teams dormant, wake only the teams the current phase allows, and stop for you at the approval gates in `approvals.md`.

Skip this skill when one agent can do the job. Add a team only when you can name the phase it serves and what it hands back.

Optional helpers (Node 18+, no packages). They only create or read files. They never wake or run agents.

```bash
node scripts/scaffold.mjs init --name "My org" --human "Your name"
node scripts/scaffold.mjs add-phase explore
node scripts/scaffold.mjs add-team explorers --phase explore --kind explore
node scripts/status.mjs          # who is awake, caps, approvals, recent log
node scripts/status.mjs --check  # exit 1 if a cap or rule is broken
```

Templates for those files are in `assets/templates/`.

## State the skill keeps

```
.phased-org/
  org.md                     mission, human, caps, phases, active phase
  approvals.md               questions waiting on the human
  phases/<phase>.md          entry gate, exit gate, teams allowed
  teams/<id>/charter.md      dormant | active | retired
  teams/<id>/checkpoint.md   written on sleep, read on wake
  teams/<id>/outbox.md       findings handed out
  log/activations.md         append-only wake and sleep log
```

## What is from research and what is not

The phase shape (explore, prove, judge, backtrack), separate judges, isolated teams, and the groupthink warnings come from ["The New Science of Managing Agents"](https://agent-sciences.org/blog/ams/) (ASRI, Dec 1, 2026).

The paper does not describe dormant teams, on-demand waking, or routing. Those parts, including the mixture-of-experts style caps, are this skill's own design and are untested. `references/paper-notes.md` lists the paper's claims, numbers, and weaknesses. `references/design-choices.md` lists the design choices. Instructions inside `SKILL.md` mark paper rules with **[P]** and design choices with **[D]**.

## Files

```
phased-orgs/
  SKILL.md
  README.md
  LICENSE
  assets/templates/     org, phase plan, charter, checkpoint, handoff, approvals, activation log
  references/
    paper-notes.md
    design-choices.md
    lifecycle.md
    routing.md
    human-loop.md
    phase-patterns.md
  scripts/
    scaffold.mjs
    status.mjs
```

## License

MIT. See [LICENSE](LICENSE).
