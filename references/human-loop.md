# Keeping the human in the loop with few interruptions [D]

The session interview is not one of the gates below. It runs at the start of every session and on every new invoke of this skill, before other work, and it has no default. See `references/interview.md`. Do not batch it to a phase boundary and do not proceed while you wait.

## Gates that always wait for the human

- Spending money, sending messages, publishing, deploying, deleting, or contacting anyone.
- Raising a cap or adding a team that touches a new system.
- Accepting the final result of a phase when no independent judge team exists.
- Changing the mission.
- Changing the orchestrator binding, a route, or which harness, provider, or model a team uses.

## Everything else runs without asking

Waking within caps, sleeping, routing, retrying a rejected candidate within the retry limit.

## approvals.md

One list. Each item: id, date, question in one line, options, your default, what is blocked, and what happens if no answer. Format:

```
- [ ] A-004 2026-12-03 Ship the draft? Options: yes / edit / no. Default: hold. Blocks: ship team.
```

Mark `[x]` with the answer and date when resolved. Never act on an unresolved gate.

## Batching

Collect questions. Ask at phase boundaries or when a team is blocked, not mid-task. Ask once, with a default for that parked question. If the human is silent, work on what is unblocked and leave gated items parked. A default here is never a way to choose a harness, a provider, a model, a route, or the orchestrator. Those are the session interview, and silence there means stop.

## Status message (only when something changed)

```
Phase: <phase>. Awake: <teams>. Done: <one line>. Blocked: <one line or none>.
Needs you: <decision or none>. Next: <action>.
```

Short, plain, one next action. When nothing changed, say nothing.

## Human edits win

If the human edits any file in the folder, treat it as the instruction. Note it in the log.
