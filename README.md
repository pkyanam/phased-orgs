# phased-orgs

An agent skill for running a **phased org** with your agent: teams that live on disk as charters, stay dormant, and are woken only for the phase that needs them. Each team runs on a harness, a provider and a model that you named. The orchestrator wakes the fewest teams that can finish the phase, an independent judge checks the result against a gate you wrote, and the team goes back to sleep with a checkpoint.

Everything the org remembers is plain Markdown in `.phased-org/`, so another model or machine can pick the work up. A worker exists only for one wake. The team outlives it.

## Install

```bash
npx skills add pkyanam/phased-orgs
```

To replace an older install:

```bash
npx skills add pkyanam/phased-orgs --force -g
```

The `skills` CLI needs Node.js 22.20 or later. `SKILL.md` is at the repository root, so the CLI finds it with no extra config. Other useful flags:

```bash
npx skills add pkyanam/phased-orgs -g                       # global, all projects
npx skills add pkyanam/phased-orgs -a claude-code -a cursor # pick agents
npx skills add pkyanam/phased-orgs --copy                   # copy instead of symlink
npx skills add pkyanam/phased-orgs --list                   # list what it finds, install nothing
```

For a manual install, copy this folder into your agent's skills directory without renaming it. The [skills CLI docs](https://github.com/vercel-labs/skills/blob/main/docs/agents.md) list the directory for each agent.

## Use it

Ask in plain language, or name the skill:

```
Use the phased-orgs skill: set up a phased org for shipping the billing rewrite.
```

What happens:

1. **It asks you first, every session.** With no org on disk, it interviews you: the org's name and mission, the orchestrator seat, each worker route, the phases with their exit gates and judges, the teams, and the caps. It uses the harness's question tool when there is one. With an org on disk, it shows you the roster and asks one question: run it as written, change something, or this session is not the orchestrator.
2. **It never picks a seat.** The orchestrator and every route are a harness, a provider and a model that you named. The agent will not choose, recommend or default them, and it will not treat the model you are talking to as the orchestrator unless you say so. Different teams can run on different seats.
3. **It runs the loop.** For the active phase it wakes the fewest teams that can meet the exit gate, each on its route. Each worker gets a generated brief, writes an outbox entry and a checkpoint, and replies in one line. A judge team, or you, accepts or rejects. A reject goes back to the producer with the smallest fix, up to the retry cap you set.
4. **It stops at your gates.** Spending, sending, publishing, deploying, deleting, contacting someone, and any change to the org wait for you.

Skip this skill when one agent can do the job.

## The state tool

`scripts/org.mjs` (Node 18+, no packages) creates the files, checks the org, and makes every state change. It never starts an agent and never fills in a seat. It refuses a step that would break a rule, and says what to do next:

- `wake` needs a session key that only `confirm` prints, so a new session cannot wake a team before you have answered.
- The definition is fingerprinted when you confirm. Any later edit to a seat, a cap, a phase or a team makes `wake` refuse until you confirm the change.
- Caps, the retry cap, and "a team never judges itself" are checked at `wake`.
- `sleep` refuses when the worker left no outbox entry or checkpoint.

```bash
node scripts/org.mjs help
node scripts/org.mjs status          # roster, caps, active phase and gate, recent log
node scripts/org.mjs status --check  # exit 1 if anything is wrong
```

You can read and edit every file yourself. An edit to the definition means the agent asks you to confirm before the next wake.

## State the skill keeps

```
.phased-org/
  org.md                        mission, caps, orchestrator seat, confirmation
  routes/<id>.md                one harness, provider and model for a worker seat
  phases/<id>.md                order, exit gate, judge, retry cap, human gates
  teams/<id>/charter.md         dormant | active | retired, kind, phases, route, purpose, scope
  teams/<id>/brief.md           generated for the current worker
  teams/<id>/checkpoint.md      written by a worker for the next worker
  teams/<id>/history/           the checkpoint after each wake
  teams/<id>/outbox.md          one entry per wake: the only thing other seats read
  approvals.md                  questions waiting on you
  log/activations.md            append-only record of every state change
```

## What is from research and what is not

Changing structure by phase (explore, prove, judge, backtrack), judges that are separate from producers, isolated teams, and the warnings about agents agreeing with each other come from ["The New Science of Managing Agents"](https://agent-sciences.org/blog/ams/) (ASRI, Dec 1, 2026). `references/paper-notes.md` lists its claims, numbers and weaknesses.

The post does not describe dormant teams, on-demand waking, routes, caps, the session interview or the state tool. Those are this skill's own design and are untested. `references/design-choices.md` explains them and lists the known weak points.

## Files

```
phased-orgs/
  SKILL.md                 what the orchestrator reads every time
  scripts/org.mjs          the state tool
  assets/templates/        org, route, phase, charter, checkpoint, worker and judge briefs, entry formats
  references/
    interview.md           defining or changing an org
    operations.md          choosing teams, rejections, approvals, changes
    phase-patterns.md      phase layouts to choose from
    by-hand.md             the same steps without Node
    design-choices.md      why it works this way
    paper-notes.md         what the research post claims
```

## License

MIT. See [LICENSE](LICENSE).
