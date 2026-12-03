# Team lifecycle [D]

States: `dormant`, `active`, `retired`. Only the orchestrator or the human changes state, and every change gets a log line in `log/activations.md`.

## Wake

1. Check caps (`status.mjs --check`).
2. In `charter.md` set `state: active`, `phase`, `last_woken`, `wake_reason`.
3. Append to the log: `DATE | wake | team | phase | reason | cap n/N`.
4. Start workers from the charter, on its route only. Read `routes/<id>.md` and use that harness, provider, and model. Log the route id. If you cannot start that route, ask the human. Do not substitute this session or another route. Hand them: charter, `checkpoint.md`, the task, the allowed tools, the exit criterion. Do not hand them other teams' internals.

## Work

Workers write to `teams/<id>/` only. Findings go to `outbox.md` in the handoff format. Chatter stays in the team. [P]

## Checkpoint and sleep

Write `checkpoint.md` from `assets/templates/checkpoint.md`:

- Goal and current state in five lines.
- What is done, what is open, what was rejected and why.
- Links to artifacts (paths, commits, files). No pasted blobs.
- Next action for whoever wakes it.
- Confidence and known gaps.

Then set `state: dormant`, clear `wake_reason`, log `sleep`. A team with open work and no checkpoint may not sleep.

## Handoff format (outbox entries)

```
## <DATE> <team> -> <receiver>
Claim: one sentence.
Evidence: paths or links.
Confidence: low | medium | high, and why.
Not checked: what is missing.
Needs: decision, approval, or nothing.
```

Receivers read claims and evidence, not transcripts. [P]

## Judge acceptance

The judge writes `ACCEPT` or `REJECT` with reasons in its own outbox. On REJECT, the orchestrator logs `backtrack`, restores the earlier state named in the phase file and wakes producers again. Cap the retries in the phase file (default 3), then ask the human.

## Retire

Set `state: retired`, move on. Keep the folder for history.

## Changing a charter

Edit with a log line: `DATE | charter | team | change | why | evidence`. One good run is not evidence. [P] Re-test first.
