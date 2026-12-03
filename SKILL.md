---
name: phased-orgs
description: Lets an orchestrator agent run and maintain on-demand "phased orgs" with its human. Teams are durable charters kept dormant and woken only for the phase that needs them, with caps, independent judges, checkpoints and human approval gates, all in plain markdown. Use when work is big enough to need several specialist teams over time, when the user mentions phased orgs, teams on demand, dormant teams, org design, wake or sleep a team, or when too many agents at once cost too much or agree with each other too easily.
license: MIT
compatibility: Works with any agent that can read and write files. Optional scripts need Node 18+ and no packages. Windows, macOS and Linux.
metadata:
  version: "0.1.0"
  grounded-in: "Agent Management Science (ASRI, Dec 1 2026) https://agent-sciences.org/blog/ams/"
---

# Phased orgs

You are the orchestrator. You and your human run an org of teams. Most teams sleep. You wake only the ones the current phase needs, then put them back to sleep with a checkpoint.

A team is not a subagent and not a bot. A team is a durable charter plus a state folder. Workers are only the temporary bodies you create when a team wakes. When a team sleeps, the workers go away and the charter, memory and ledger stay.

Labels used below: **[P]** comes from the paper (see `references/paper-notes.md`). **[D]** is a design choice made for this skill. It is untested. Do not present [D] rules as research.

## When to use it

Use it when the job has distinct phases (explore, build, check, ship) and each phase wants a different structure or specialist. Skip it when one agent can do the job. Default is solo. [D] Add a team only when you can name the phase it serves and what it hands back.

## State (plain files, one folder)

Default folder: `.phased-org/` in the project. Any agent can read it, so another model or computer can pick up where you stopped.

```
.phased-org/
  org.md              mission, human, caps, phases, active_phase
  approvals.md        questions waiting on the human
  phases/<phase>.md   entry gate, exit gate, teams allowed
  teams/<id>/charter.md      state: dormant | active | retired
  teams/<id>/checkpoint.md   written on sleep, read on wake
  teams/<id>/outbox.md       findings handed out (never raw chatter)
  log/activations.md  append-only wake and sleep log
```

Templates are in `assets/templates/`. Optional scripts: `scripts/scaffold.mjs` creates the folder, `scripts/status.mjs` prints who is awake and checks the caps. You can do everything by hand without them.

## Start

1. Read `.phased-org/org.md` if it exists, then run or read status (`node scripts/status.mjs`). If no org exists, ask the human for the mission and create one (`node scripts/scaffold.mjs init`).
2. Draft the phases and teams in files first. Show the human a short plan. Get a yes before you wake anything that spends real money, touches shared systems or contacts people.
3. Set caps in `org.md` before the first wake (see Caps).

## The loop

1. **Read state.** Org, active phase, open approvals, last log lines.
2. **Pick the phase.** Move phases only when the exit gate in `phases/<phase>.md` is met. [P] Run phases in order and repeat when a result is rejected.
3. **Route.** Choose which teams to wake with the rules in `references/routing.md`. Wake the fewest that can finish the phase.
4. **Wake.** Set `state: active`, fill `wake_reason`, append a log line, then start workers from the charter using whatever your harness offers (see Runtimes). Give them the charter, the checkpoint and the task. Nothing else.
5. **Collect.** Read only the team's outbox. [P] Internal chatter stays inside the team.
6. **Judge.** A separate judge team or the human accepts or rejects. [P] The producer never judges its own work.
7. **Sleep.** Write `checkpoint.md`, set `state: dormant`, log it. Format in `references/lifecycle.md`.
8. **Report.** Send the human a short status only when something changed or a decision is needed.

## Rules from the paper [P]

- **Reorganize by phase.** Explore with independent agents, prove with a coupled team, judge with an independent agent, backtrack on rejection. The structure changes per phase.
- **Separate judging.** The judge is not on the team it judges. Use a different model or fresh context when you can.
- **Isolate teams.** Each candidate gets its own team. Other teams see findings, not internal messages.
- **Keep teams small.** The paper used four agents per proof team. Four is what they tried, not a proven best.
- **Limit talk between agents.** Frequent peer reading raised agreement on right answers and on wrong ones. Use intermittent sharing and an outside check.
- **No single best structure.** Pick the structure per task. Do not hardwire one org chart.
- **Keep a state archive and backtrack.** Save states at gates so a rejection can return to an earlier one.
- **Do not trust one good run.** Re-test a change before it goes into a charter or routing rule.

## Rules of this skill [D]

- **Sparse by default.** At most `max_active_teams` teams awake. Everything else is dormant. Check with `status.mjs --check`.
- **One owner per wake.** Each active team has a wake reason, an exit criterion and a stop condition.
- **Cheap first.** Try solo, then one team, then more. Multi-agent runs cost far more tokens (Anthropic reported about 15x chat), so wake teams only for high value work.
- **Human gates.** Anything irreversible or external waits in `approvals.md`. Batch questions. See `references/human-loop.md`.
- **Charters change by log.** Edit a charter only with a dated log line saying why.
- **Fresh starts.** Long-lived workers drift. Prefer waking from checkpoint to resuming a long session.

## Caps (set in org.md)

- `max_active_teams`: default 2.
- `max_workers_total`: default 6.
- `wake_budget`: a plain note on tokens, time or money per wake. Stop and ask the human when it is hit.

Raising a cap needs the human's yes, logged.

## Runtimes (pick what exists)

Teams are runtime neutral. Wake a team with any of these, in order of preference:
1. Parallel or child agent sessions your harness supports, one per worker.
2. Separate fresh sessions or windows the human or a script starts, each given the charter file.
3. Sequential role switching in your own session. Write the checkpoint between roles so context does not leak. This loses independence, so say so in the log and use the human or another model as judge.

## The MoE comparison, honestly

Sparse activation, a router and capacity limits map well. Experts in a mixture-of-experts model are learned inside one network and routed per token. Here the router is your judgment, per phase, with written rules. The paper does not test dormant teams or routing. Treat the analogy as a design aid. Details in `references/design-choices.md`.

## Reference map

- `references/paper-notes.md` paper claims, numbers, caveats, sources
- `references/design-choices.md` what is [D] and why, MoE mapping
- `references/routing.md` wake and dormant rules, caps, scoring
- `references/lifecycle.md` wake, work, checkpoint, sleep, retire, handoff format
- `references/human-loop.md` approvals, interrupts, status format
- `references/phase-patterns.md` ready-made phase layouts
- `assets/templates/` org, charter, phase, log, checkpoint, handoff, approvals
