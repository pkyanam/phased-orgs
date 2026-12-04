# Design choices

Everything here is the author's design, not research. Test it on your own work and keep what helps. What the research post does claim is in `paper-notes.md`.

## Why teams persist and workers do not

The human asked for "teams on demand like a proper org", not subagents and not bots. A subagent is a call that ends. A bot runs all the time. A team here is a charter and a ledger on disk. It can be woken by any runtime, costs nothing while asleep, and can be picked up by a different model or machine. Identity lives in files.

## Why the agent does not choose the seat

The human may want one model, on one provider, in one harness, as the orchestrator, and other combinations for workers. That roster is the org. An agent that fills it from whatever session it happens to be running in collapses every route onto itself. So the roster is asked at the start of every session, through the harness question tool when there is one, and an unset field stops everything. A file from an earlier session is shown back and confirmed. It is not reused in silence.

The agent may list what the harness itself reports as available, in the harness's order, because an exact id avoids a route that fails at wake time. It may not list from memory, rank, or pre-select.

## Why the rules are in a tool and not in the prompt

Earlier versions restated "do not choose a seat" and "do not exceed the cap" in every section. Repetition costs context on every invocation and still depends on the agent remembering. The state tool holds those rules instead:

- `wake` needs a session key that only `confirm` prints, so a new session cannot wake anyone before the human has answered. `confirm` records the human's reply in the log, so skipping the question means inventing a quote.
- The definition (seats, caps, phases, teams, gates) is fingerprinted at confirm. Any later edit, by the tool or by hand, makes `wake` refuse until the human confirms the new definition.
- Caps, the retry cap, phase membership, and "a team never judges itself" are checked at `wake`.
- `sleep` refuses when the worker left no outbox entry or checkpoint.

A refusal says what to do next, so the instruction arrives at the moment it applies and costs nothing before then. An agent that wants to cheat still can, by editing files and inventing a quote. The tool makes the right path the short one and the wrong path deliberate.

## Why the worker brief is generated

The brief is the whole of what a worker knows about the org. Generating it from templates keeps every wake's instructions the same, saves the orchestrator from writing them out each time, and keeps the orchestrator's assumptions out of teams that are supposed to work without them. The orchestrator's prompt to a worker is one line that points at the brief.

A worker replies in one line and writes everything else to its outbox and checkpoint. The orchestrator reads the outbox entry and nothing more. This is what keeps the one long-lived context small.

## Why judges get less

A judge's brief gives it the outbox entry, the evidence the entry names, and the gate. It is told that the producer's claim and confidence are the things under test. The post found that agents tend to agree with what they are told, so the judge is told as little of the producer's reasoning as possible.

## Why a cap

Anthropic reported about 15x tokens for multi-agent chats. The post lists agent scaling as an open question. Cursor found simpler beat elaborate. A hard cap is the cheap safe shape. The number belongs to the human.

## The mixture-of-experts comparison

| Mixture of experts | Phased org | Where it breaks |
|---|---|---|
| Experts | Teams (charters) | Experts are learned weights. Teams are written roles. |
| Router | The orchestrator choosing teams | MoE routing is learned and per token. This is judgment, per phase. |
| Top-k activation | `max_active_teams` | Same idea: fixed compute, most of it dormant. |
| Capacity factor | `max_workers_total` | Overflow work waits. It is not dropped. |
| Shared layers | The orchestrator and the human | They are always on. |

Use the comparison to think about cost. It is not evidence that this kind of routing works for agents.

## Known weak points

- Which team to wake is the orchestrator's judgment. Nobody has shown it picks well.
- A judge on the same model as the producer shares its blind spots. Whether the judge sits on a different route is the human's call.
- Checkpoints can drop detail. They are kept short and point to artifacts.
- Exit gates are only as good as the human's wording. A vague gate makes the judge's verdict a matter of taste.
- The session key and the recorded reply are deterrents. They do not prove the human was asked.
- The post tested math proofs. Other domains may need other phases.
