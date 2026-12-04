# Operations

Detail for the loop in `SKILL.md`. `org` stands for `node <this skill's folder>/scripts/org.mjs`.

## Choosing which teams to wake

`org status` lists the dormant teams that serve the active phase. Among those:

1. Work out what the exit gate needs that does not exist yet. Wake only teams whose purpose produces one of those things.
2. Wake the fewest that cover it. A judge team counts toward the cap like any other, so leave room for it or sleep the producers first.
3. Order: producers, then the judge, then any ops or ship team once the judge has accepted and the human gate has cleared.

Keep a team asleep when its last wake produced nothing that changed a decision, when it was already woken for the same task with no new input, when it waits on an open approval, or when you cannot say what the wake would add.

The structure inside a phase follows the phase's purpose. This part comes from the research post:

- Exploring: independent workers that do not read each other, covering different angles.
- Building or proving: one small team that works closely, on one candidate at a time.
- Checking: a judge that did not see the work being made.
- After a rejection: go back to a saved state and try the fix, or another candidate.

## After a rejection

`org backtrack --reason "…"` counts the rejection against the phase's retry cap. Then wake the producer with the judge's smallest fix as the task, and add `--reads <judge-team>` so the worker can read the verdict itself.

When the judge rejected the whole approach, a fix is the wrong task. Wake the producer with `--restore N` to start from the checkpoint saved after wake N, or go back to an earlier phase with `org phase <id> --because "…"`.

Past the retry cap, tell the human what was tried and what was rejected, and ask how to go on. They can raise the cap with `org set phase/<id> max_retries=N`, which needs a new confirm.

## Approvals

`approvals.md` holds one line per open question:

```
- [ ] A-004 2026-12-03 Deploy the build to staging? Options: yes / wait / no. Blocks: ship.
```

When the human answers, change `[ ]` to `[x]` and add their answer and the date. Never act on an open item.

Collect questions and ask them together, at a phase boundary or when a team is blocked. While an item is open, keep working on whatever it does not block. Waking within the caps, sleeping, choosing teams, and retrying within the retry cap need no approval.

## Changing the org

Every change to the definition is the human's. Ask, make the change, then show `org status --full` and confirm again, because `org wake` refuses until the new definition is confirmed.

- A setting: `org set <org|route/<id>|team/<id>|phase/<id>> key=value`.
- Longer text (mission, a team's purpose or scope, a phase's exit gate): edit the file.
- A new route, phase or team: the `add-` commands, with only what the human said.
- Retiring a team: propose it when a team has gone several phases without a wake. `org retire <team> --said "<the human's words>"`. The folder stays for the record.

When the human edits a file themselves, their edit is the instruction. Show them `org status --full` and confirm as usual.

## When a team has more than one worker

`org wake` prints how many to start, and each gets the same prompt. Coupled workers share `teams/<id>/board.md`. Independent workers do not read each other. Each appends its own outbox entry, and `org sleep` prints them all. Start parallel workers together when the harness allows it.

## What the files are for

```
.phased-org/
  org.md                        the definition's root: mission, caps, orchestrator seat, confirmation
  routes/<id>.md                one harness, provider and model, plus the dispatch note
  phases/<id>.md                order, exit gate, judge, retry cap, human gates
  teams/<id>/charter.md         kind, phases, route, size, purpose, scope, and its state
  teams/<id>/brief.md           written by wake for the current worker
  teams/<id>/checkpoint.md      written by a worker for the next worker
  teams/<id>/history/           the checkpoint as it stood after each wake
  teams/<id>/outbox.md          one entry per wake: what other seats may read
  approvals.md                  questions waiting on the human
  log/activations.md            append-only record of every state change
```
