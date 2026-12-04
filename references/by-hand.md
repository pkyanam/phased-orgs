# Running the org without the state tool

Use this only when Node is not available. The state tool checks each step for you. By hand, you check it yourself, in the order below, and stop at the first check that fails.

Files come from `assets/templates/`. Copy a template, replace each `{{NAME}}` with the human's answer, and write `UNSET` for anything they have not answered.

## Confirm

Before any wake in a session, show the human the org (name, mission, orchestrator seat, each route, each phase with its gate and judge, each team with its route, the caps) and ask whether to run it as written and whether this session is the orchestrator. On a clear yes, set `defined: true`, `confirmed` to today, and `orchestrator_here` in `org.md`, and add a `confirm` line to the log with their reply. Any later change to a seat, a cap, a phase or a team means asking again.

## Wake

Check, in order:

1. Every field in `org.md`, every route and every charter has a real value, and the human confirmed the org in this session with this session as the orchestrator.
2. The team is `dormant` and lists the active phase in `phases`.
3. Active teams plus one is within `max_active_teams`, and active workers plus this team's `size` is within `max_workers_total`.
4. Rejections logged for this phase since it last started are not above its `max_retries`.
5. A judge team has a subject that is another team, and that team is asleep.

Then:

1. Note how many entries the team's `outbox.md` has.
2. In the charter set `state: active`, add one to `wakes`, and set `last_woken` and `wake_reason`.
3. Write `teams/<id>/brief.md` from `worker-brief.md`, or from `judge-brief.md` for a judge. Fill in the task, the phase's exit gate, the team's purpose and scope, the budget from `org.md`, and the entry format from `handoff.md` or `verdict.md`.
4. Append a log line in local time: `TIME | wake | team | phase, route, wake number, task | caps in use`.
5. Start `size` workers on the team's route with this prompt and nothing else: `Read <path to brief.md> and do exactly what it says.`

## Sleep

Check that the worker added an outbox entry and rewrote the checkpoint. If it did not, start one fresh worker with the same prompt before giving up on the wake.

Then copy `checkpoint.md` to `history/checkpoint-<wake number>.md`, set `state: dormant`, clear `wake_reason`, append a `sleep` log line, and read only the new outbox entry.

## Phase change, rejection, retirement

- Phase: only with no team awake. Set `active_phase` in `org.md` and log `phase` with what met the gate. A human gate needs the human's yes first, quoted in the log line.
- Rejection: log `backtrack` with the failed criterion, then wake the producer with the judge's smallest fix.
- Retirement: with the human's yes, set `state: retired` and log `retire`.
