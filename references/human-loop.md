# Keeping the human in the loop with few interruptions [D]

## Gates that always wait for the human

- Spending money, sending messages, publishing, deploying, deleting, or contacting anyone.
- Raising a cap or adding a team that touches a new system.
- Accepting the final result of a phase when no independent judge team exists.
- Changing the mission.

## Everything else runs without asking

Waking within caps, sleeping, routing, retrying a rejected candidate within the retry limit.

## approvals.md

One list. Each item: id, date, question in one line, options, your default, what is blocked, and what happens if no answer. Format:

```
- [ ] A-004 2026-12-03 Ship the draft? Options: yes / edit / no. Default: hold. Blocks: ship team.
```

Mark `[x]` with the answer and date when resolved. Never act on an unresolved gate.

## Batching

Collect questions. Ask at phase boundaries or when a team is blocked, not mid-task. Ask once, with a default. If the human is silent, work on what is unblocked and leave gated items parked.

## Status message (only when something changed)

```
Phase: <phase>. Awake: <teams>. Done: <one line>. Blocked: <one line or none>.
Needs you: <decision or none>. Next: <action>.
```

Short, plain, one next action. When nothing changed, say nothing.

## Human edits win

If the human edits any file in the folder, treat it as the instruction. Note it in the log.
