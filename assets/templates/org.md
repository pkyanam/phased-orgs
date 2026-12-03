---
name: {{ORG_NAME}}
human: {{HUMAN}}
created: {{DATE}}
defined: false
confirmed:
orchestrator_here: false
active_phase: none
max_active_teams: {{MAX_ACTIVE_TEAMS}}
max_workers_total: {{MAX_WORKERS}}
wake_budget: {{WAKE_BUDGET}}
orchestrator_harness: UNSET
orchestrator_provider: UNSET
orchestrator_model: UNSET
---

# {{ORG_NAME}}

## Mission

{{MISSION}}

## Human

{{HUMAN}}. Reachable through: UNSET. Prefers: UNSET.

## Orchestrator

The seat that runs the loop. The human names the harness, the provider, and the model. The agent that wrote this file is not implied.

- Harness: UNSET
- Provider: UNSET
- Model: UNSET
- This session is that seat: no

## Routes

One file per route in `routes/<id>.md`. A route is a harness, a provider, and a model. Workers start only on a route listed there. None exist until the human adds them.

## Phases

List in order. Each has a file in `phases/`.

1. (phase id): (one line)

## Teams

Teams live in `teams/<id>/charter.md`. Each charter names a route id. Run `node scripts/status.mjs` for the live view.

## Standing rules

- The org is not defined until the human has confirmed it in this session and `defined` is true.
- `UNSET` means stop and ask. Do not invent a harness, a provider, or a model.
- This session runs the loop only when `orchestrator_here` is true.
- Add a team only for a named phase, on a route the human named.
- Judges are never on the team they judge.
- Irreversible or external actions wait in `approvals.md`.
- Charter edits need a log line. Route changes need the human's yes.
