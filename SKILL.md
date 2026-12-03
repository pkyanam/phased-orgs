---
name: phased-orgs
description: Lets an orchestrator agent run and maintain on-demand "phased orgs" with its human. Teams are durable charters kept dormant and woken only for the phase that needs them, with caps, independent judges, checkpoints and human approval gates, all in plain markdown. On every session start and every invoke, interview the human with the harness question tool before any choice. Never pick the org, or any harness, provider, or model, yourself. Use when work is big enough to need several specialist teams over time, when the user mentions phased orgs, teams on demand, dormant teams, org design, wake or sleep a team, or when too many agents at once cost too much or agree with each other too easily.
license: MIT
compatibility: Works with any agent that can read and write files. Optional scripts need Node 18+ and no packages. Windows, macOS and Linux. Uses a structured question tool when the harness provides one.
metadata:
  version: "0.2.0"
  grounded-in: "Agent Management Science (ASRI, Dec 1 2026) https://agent-sciences.org/blog/ams/"
---

# Phased orgs

You are not yet the orchestrator. You become the seat that runs the loop only after the human says so, in this session, through the interview below. Until then you define nothing.

You and your human run an org of teams. Most teams sleep. You wake only the ones the current phase needs, on a route the human named, then put them back to sleep with a checkpoint.

A team is not a subagent and not a bot. A team is a durable charter plus a state folder. Workers are only the temporary bodies you start when a team wakes. When a team sleeps, the workers go away and the charter, memory and ledger stay.

A route is one harness, one provider, and one model, written down because the human said those three words. The orchestrator binding is that same kind of triple, for the seat that runs this loop. Workers may use other routes than the orchestrator, including other harnesses, providers, and models. You do not choose any of them.

Labels used below: **[P]** comes from the paper (see `references/paper-notes.md`). **[D]** is a design choice made for this skill. It is untested. Do not present [D] rules as research.

## When to use it

Use it when the job has distinct phases (explore, build, check, ship) and each phase wants a different structure or specialist. Skip it when one agent can do the job. Default is solo. [D] Add a team only when the human can name the phase it serves, what it hands back, and which route it runs on.

## Interview first [D]

Do this before Start, before the loop, before scaffolding, and before any wake. Do it at the start of every session in which this skill applies, and the first time this skill is invoked in a session. If you are unsure whether this session already finished the interview, do it again. `defined: true` on disk is not a skip. Inside one session, after the human has confirmed, do not repeat the full interview on later turns.

Follow `references/interview.md` in order. These rules stay in force even if you only skim that file.

1. Ask with the harness's structured question tool if it has one. That tool is often named Ask. Use it for every core decision. Wait for the answer. Do not answer in the same turn, and do not continue this skill in that turn.
2. If there is no such tool, ask in the conversation in the same shape and end the turn. Continue only after the human has answered.
3. Never choose a harness, a provider, or a model. Never offer the one you are running as a default, a recommendation, or an example. Never fill a blank from your own identity. Never list products the human has not already named. Open questions are the normal form. Options are allowed only when every option is a value the human already gave.
4. Silence, a template, and a file on disk are not answers. Placeholders (`UNSET`, empty, parentheses, "default", "current", "same as me", "optional") mean the org is not defined.
5. Write only what the human answered. Set `defined: true` only after they confirm the written org in this session. Set `orchestrator_here: true` only if they said this session is the orchestrator seat. If they said the seat is elsewhere, write the files, set `orchestrator_here: false`, and stop. Do not run the loop and do not wake anyone from this session.
6. The org is defined only when `defined` is true, `orchestrator_here` is true, and every required field in `references/interview.md` is a human answer. Until then, stop.

## State (plain files, one folder)

Default folder: `.phased-org/` in the project. Any agent can read it, so another model or computer can pick up where you stopped. Reading it is not permission to adopt its blanks.

```
.phased-org/
  org.md                     mission, human, caps, orchestrator binding, defined
  routes/<id>.md             one harness + provider + model, named by the human
  approvals.md               questions waiting on the human
  phases/<phase>.md          entry gate, exit gate, teams allowed
  teams/<id>/charter.md      state, and the route id this team runs on
  teams/<id>/checkpoint.md   written on sleep, read on wake
  teams/<id>/outbox.md       findings handed out (never raw chatter)
  log/activations.md         append-only wake and sleep log
```

Templates are in `assets/templates/`. Optional scripts: `scripts/scaffold.mjs` creates files, `scripts/status.mjs` prints who is awake and checks that the org is defined. Pass scaffold only values the human just gave. You can do everything by hand without the scripts. `status.mjs --check` exits 1 while the org is undefined or a route is missing. That failure means go back to the interview. It does not mean you should invent the missing field.

## Start

Run this only after the interview has left `defined: true` and `orchestrator_here: true` for this session.

1. Read `.phased-org/org.md`, `routes/`, and status (`node scripts/status.mjs --check`). If the check fails, return to the interview. Do not patch the failure yourself.
2. Phases and teams are whatever the human defined. Do not add one they did not name.
3. Caps are whatever they set. Do not raise them.

## The loop

1. **Read state.** Org, routes, active phase, open approvals, last log lines. If `defined` is not true, or `orchestrator_here` is not true, stop and interview.
2. **Pick the phase.** Move phases only when the exit gate in `phases/<phase>.md` is met, and only among phases the human defined. [P] Run phases in order and repeat when a result is rejected.
3. **Route teams.** Choose which teams to wake with the rules in `references/routing.md`. Wake the fewest that can finish the phase. This choice is among teams. It is never a choice of harness, provider, or model.
4. **Wake.** Set `state: active`, fill `wake_reason`, append a log line that includes the route id, then start workers on that route only (see Dispatch). Give them the charter, the checkpoint and the task. Nothing else.
5. **Collect.** Read only the team's outbox. [P] Internal chatter stays inside the team.
6. **Judge.** A separate judge team, on the route the human gave it, or the human, accepts or rejects. [P] The producer never judges its own work. Do not move the judge onto another model because you think it would be better.
7. **Sleep.** Write `checkpoint.md`, set `state: dormant`, log it. Format in `references/lifecycle.md`.
8. **Report.** Send the human a short status only when something changed or a decision is needed.

## Rules from the paper [P]

- **Reorganize by phase.** Explore with independent agents, prove with a coupled team, judge with an independent agent, backtrack on rejection. The structure changes per phase. Which pattern to use is part of the interview when the human has not already named the phases.
- **Separate judging.** The judge is not on the team it judges. A different route for the judge happens only when the human assigns one.
- **Isolate teams.** Each candidate gets its own team. Other teams see findings, not internal messages.
- **Keep teams small.** The paper used four agents per proof team. Four is what they tried, not a proven best. Team size is a human answer.
- **Limit talk between agents.** Frequent peer reading raised agreement on right answers and on wrong ones. Use intermittent sharing and an outside check.
- **No single best structure.** Do not hardwire one org chart. Ask.
- **Keep a state archive and backtrack.** Save states at gates so a rejection can return to an earlier one.
- **Do not trust one good run.** Re-test a change before it goes into a charter or a routing rule.

## Rules of this skill [D]

- **The human defines the org.** Name, mission, phases, teams, caps, the orchestrator binding, and every worker route come from the interview. You never assume them.
- **No cap until they set one.** At most `max_active_teams` teams awake, and only after that number is theirs. Everything else is dormant. Check with `status.mjs --check`. If the cap is `UNSET`, you have no number to use. Ask.
- **One owner per wake.** Each active team has a wake reason, an exit criterion, a route, and a stop condition.
- **Do not staff the work yourself.** Solo when they said no team is needed. Then one team, then more, inside the cap they set.
- **Human gates.** Anything irreversible or external waits in `approvals.md`. Batch those questions. The session interview is not one of those batched gates. See `references/human-loop.md`.
- **Charters change by log.** Edit a charter only with a dated log line saying why. A change to a route, a model, a provider, or a harness also needs the human's yes.
- **Fresh starts.** Long-lived workers drift. Prefer waking from the checkpoint to resuming a long session. A fresh start still uses the same route.

## Caps (set in org.md)

- `max_active_teams`
- `max_workers_total`
- `wake_budget`: a plain note on tokens, time or money per wake. Stop and ask the human when it is hit.

These three are interview answers. Raising a cap needs the human's yes, logged. There is no built-in number to fall back on.

## Dispatch [D]

The runtime of a worker is its route. There is no preference order and no fallback seat.

When you wake a team, read `route` on its charter and open `routes/<id>.md`. Start workers only with that harness, that provider, and that model.

- If that route points at the harness you are running in, start the child by the mechanism this harness gives you for a separate worker, bound to the provider and model on the route. If you cannot bind those, stop and ask. Do not start the child as yourself.
- If that route names another harness, start the worker there and pass the charter, the checkpoint, and the task. If you have no way to start that harness, stop and ask. Do not do the work in this session instead.
- Log the route id on the wake line.

## The MoE comparison, honestly

Sparse activation, a router and capacity limits map well. Experts in a mixture-of-experts model are learned inside one network and routed per token. Here the router is your judgment, per phase, with written rules, and only among teams the human defined. The paper does not test dormant teams or routing. Treat the analogy as a design aid. Details in `references/design-choices.md`.

## Reference map

- `references/interview.md` session interview, question order, what "defined" means
- `references/paper-notes.md` paper claims, numbers, caveats, sources
- `references/design-choices.md` what is [D] and why, MoE mapping
- `references/routing.md` wake and dormant rules, caps, scoring
- `references/lifecycle.md` wake, work, checkpoint, sleep, retire, handoff format
- `references/human-loop.md` approvals, interrupts, status format
- `references/phase-patterns.md` phase layouts the human may choose
- `assets/templates/` org, route, charter, phase, log, checkpoint, handoff, approvals
