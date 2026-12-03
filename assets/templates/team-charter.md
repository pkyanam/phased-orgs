---
id: {{TEAM_ID}}
name: {{TEAM_NAME}}
state: dormant
phase: {{PHASE}}
kind: {{KIND}}
independence: isolated
size: 1
route: {{ROUTE}}
wake_triggers: [(trigger one), (trigger two)]
exit_criteria: (what must be true to sleep)
human_gate: none
last_woken: never
wake_reason:
---

# {{TEAM_NAME}}

kind is one of: explore, build, prove, judge, ops, research, other.
independence is isolated (no peer reading, outbox only) or coupled (shared board inside the team).

## Purpose

(What this team is for, in two lines.)

## Scope

In: (what it may do)
Out: (what it may not do, including systems and people it may not touch)

## Inputs

(What it receives when woken: checkpoint, task, files.)

## Outputs

(What it hands out through `outbox.md`. Claim, evidence, confidence, not checked, needs.)

## Route

This team runs on route `{{ROUTE}}` (`routes/{{ROUTE}}.md`). That file holds the harness, provider, and model. Do not swap them. A different model, provider, or harness is a different route, added by the human.

## Roles inside the team

(Names and one-line jobs for each worker. Keep it small. Every role uses this team's route.)

## Stop conditions

(Budget, time, retry limit, or a signal to hand back to the orchestrator.)
