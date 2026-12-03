# Routing: wake or keep dormant [D]

You are the router for teams. You are not the router for harnesses, providers, or models. Those are already written on the route the human named. If `defined` is not true, or `orchestrator_here` is not true, do not route. Return to `references/interview.md`.

Decide per phase, in this order.

## 0. Is the org defined?

`node scripts/status.mjs --check` must exit 0. A team with no route, or a route still set to `UNSET`, is not a candidate. Do not assign it your own seat while you wait.

## 1. Can you do it solo?

If one agent can finish the phase in one pass, wake nothing. Log "solo" with the reason.

## 2. Does a team match?

For each dormant team, check its charter `wake_triggers` against the phase and task. Score:

- Phase match: the team lists this phase. Required. No match, no wake.
- Trigger match: the task has a named trigger in the charter.
- Output need: the phase gate needs what this team hands out.
- Independence need: the gate needs an independent check, so a judge team is mandatory.

## 3. Pick the fewest

Wake the smallest set that covers every required output of the phase. Judge teams count toward the cap. If the cap blocks a needed team, finish or sleep another team first. Do not raise the cap quietly.

## 4. Choose structure per phase [P]

- Exploring: independent workers, no peer reading, wide.
- Building or proving: one coupled team, small, shared board.
- Checking: independent judge, no access to the producer's chat.
- After a rejection: return to the saved state and try a different candidate or variation.

## 5. Keep dormant when

- The phase is not active.
- The last wake produced no outbox item that changed a decision.
- The team was woken twice for the same trigger with no new input.
- Waiting on a human approval it depends on.
- Cost for the wake exceeds the value you can name.

## 6. Wake order for a typical phase

1. Producer team or teams (up to the cap minus one).
2. Judge team.
3. Ops or ship team only after the judge accepts and any human gate clears.

## 7. Retire

If a team has not been woken across three phase cycles, propose retiring it to the human. Retired charters stay on disk.

## Log line for every decision

`DATE | phase | woke: a,b | kept dormant: c,d | why | cap used n/N`
