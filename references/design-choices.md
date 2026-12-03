# Design choices [D]

Everything here is the author's design, not research. Test it on your own work and keep what helps.

## Why teams persist and workers do not

The human asked for "teams on demand like a proper org", not subagents and not bots. A subagent is a call that ends. A bot runs all the time. A team here is a charter and a ledger on disk. It can be woken by any runtime, put to sleep for free, and picked up by a different model or machine. Identity lives in files.

## MoE mapping

| Mixture of experts | Phased org | Where it breaks |
|---|---|---|
| Experts | Teams (charters) | Experts are learned weights. Teams are written roles. |
| Router | Orchestrator using `routing.md` | MoE routing is learned and per token. Yours is judgment and rules, per phase. |
| Top-k activation | `max_active_teams` | Same idea: fixed compute, many dormant. |
| Capacity factor, dropped overflow | `max_workers_total`, queue the rest | Overflow work waits, it is not skipped. |
| Load balancing | Rotate when a team is overused or stale | MoE trains for balance. Here you watch the log. |
| Shared layers | The orchestrator and the human | They are always on. |

Use the mapping to think about cost. Do not read it as evidence that MoE-style routing works for agents.

## Why a cap

Anthropic reported about 15x tokens for multi-agent chats. The paper lists agent scaling as open (Q1). Cursor found simpler beat elaborate. A hard cap is the cheap safe shape. The number belongs to the human. Raise it only with their yes in the log.

## Why a file registry

Plain markdown works in every harness and survives model swaps. The human can read and edit it. Scripts are optional and read or scaffold only.

## Why the agent does not choose the seat

The human may want one model, on one provider, in one harness, as the orchestrator, and other combinations for workers. That roster is the org. An agent that fills it from whatever session it happens to be running in will collapse every route onto itself. So the roster is asked at the start of every session, through the harness question tool when one exists, and `UNSET` is a hard stop. A file from an earlier session is shown back and confirmed. It is not reused in silence.

## Why human gates are explicit

The paper's judge is an agent. For real work the human is the final judge of anything irreversible. Gates are batched so the human is interrupted rarely.

## Known weak points

- Wake rules are heuristics. Nobody has shown they pick the right team.
- Sequential role switching (runtime 3) loses the isolation the paper relies on.
- Same-model judges share blind spots. Ask the human whether the judge should use a different route. Do not switch the model yourself.
- Checkpoints can drop detail. Keep them short and link to artifacts.
- The paper tested math proofs. Other domains may need other phases.
