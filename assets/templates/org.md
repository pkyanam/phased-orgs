---
name: {{ORG_NAME}}
human: {{HUMAN}}
created: {{DATE}}
active_phase: none
max_active_teams: 2
max_workers_total: 6
wake_budget: ask the human before any single wake that costs more than {{WAKE_BUDGET}}
interrupt_policy: batch questions, ask at phase boundaries
---

# {{ORG_NAME}}

## Mission

(One or two plain sentences. What is this org for, and what does done look like?)

## Human

{{HUMAN}}. Reachable through: (channel). Prefers: short status, one next action.

## Phases

List in order. Each has a file in `phases/`.

1. (phase id): (one line)

## Teams

Teams live in `teams/<id>/charter.md`. Run `node scripts/status.mjs` for the live view.

## Standing rules

- Default is solo. Add a team only for a named phase.
- Judges are never on the team they judge.
- Irreversible or external actions wait in `approvals.md`.
- Charter edits need a log line.
