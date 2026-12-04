---
name: phased-orgs
description: Runs a phased org with the human. Agent teams live on disk as charters, stay dormant, and are woken only for the phase that needs them, each on a harness, provider and model the human named, with caps, an independent judge, checkpoints and approval gates. Use for work with distinct phases that needs several specialist teams or mixed models, or when the user mentions phased orgs, agent orgs or swarms, dormant teams, or waking and sleeping teams. Every session starts by interviewing the human, and the skill never picks a harness, provider or model itself.
license: MIT
compatibility: Any agent that can read and write files. The state tool needs Node 18+ and no packages. Without Node the same steps can be done by hand. Uses the harness's structured question tool when there is one.
metadata:
  version: "0.3.0"
  grounded-in: "Agent Management Science (ASRI, Dec 1 2026) https://agent-sciences.org/blog/ams/"
---

# Phased orgs

A phased org is a set of agent teams that exist as files and are asleep most of the time. A team is a charter and a small state folder in `.phased-org/`. A worker is a fresh agent started for one wake of one team: it reads a brief, does one task, writes its result into the team's files, and ends. The team outlives every worker it has had.

The human defines the org. You run it only after the human has said, in this session, that this session is the orchestrator seat.

Three things separate this from starting subagents as you go. The rest of this file protects them.

- **The human staffs the org.** Every seat, the orchestrator's included, is a harness, a provider and a model that the human named. A worker seat written down is called a route. An agent left to staff an org fills every seat with itself, which turns the mixed org the human wanted into one model talking to itself, at a cost they never agreed to.
- **Your context stays small.** You are the one long-lived context in the org, so whatever you read is paid for again on every later turn and crowds out the state you have to track. Work happens in workers and lands in files. You handle one-line replies and short outbox entries.
- **Nothing passes on its producer's word.** A team that did not produce the work, or the human, checks it against a gate that was written down before the work started.

## The state tool

`org` below stands for `node <this skill's folder>/scripts/org.mjs`, run from the project root. It creates the files, checks the org, and makes each state change. It refuses a change that would break a cap, skip the human, or lose a checkpoint, and the refusal says what to do next, so follow it. It never starts an agent and never fills in a seat. `org help` lists the commands. Without Node, read `references/by-hand.md`.

## Each session: ask before anything else

Do this the first time the skill comes up in a session, before you wake a team or do any of the org's work. An org already on disk records what the human wanted in an earlier session. Seats, models and budgets change between sessions, so it is shown back and confirmed, never resumed silently. `org wake` enforces this: it needs a session key that only `org confirm` prints.

1. If the human says one agent is enough for this work, there is no org. Stop using this skill.
2. With no `.phased-org/org.md`, read `references/interview.md` and run the interview there. With an org on disk, run `org status --full`, show the human that roster, and ask one question: run it as written, change something, or this session is not the orchestrator. For a change, use `references/interview.md` for only the part that changes.
3. Record the answer with `org confirm --here yes|no --said "<the human's reply to that question>"`. With `--here yes` it prints the session key. With `--here no` the files are saved and this session stops there. It wakes no one, and it does not do the org's work itself instead.

How to ask:

- Use the harness's structured question tool when it has one (it is often called Ask), then end your turn and wait. Without one, ask in plain text and end your turn.
- An answer is something the human said in this session, including in the message that started the skill, so do not ask again for what they already told you. File contents, defaults, your own seat and silence are not answers.
- For a harness, a provider or a model, never choose, recommend or pre-select one, and never offer your own as the example. The options in a question may only be values the human gave this session, values already in this org's files, or values this harness's own listing reports as available right now, in the order it lists them, with free text still possible. Nothing comes from your memory. When the question tool needs a fixed option list and you have none of those values, ask in plain text.
- Put related questions in one call (a seat's harness, provider and model together), so the human answers in few turns.

## The loop

Run it only with a session key in hand.

1. **Look.** Run `org status`. It is the truth about the org. Your memory of earlier turns is not, least of all after your context was compacted. Problems it reports about the definition go back to the human.
2. **Phase.** Stay in the active phase until its exit gate is met. Status prints the gate. Move with `org phase <id> --because "<what met the gate>"`. The first phase starts the same way once the org is confirmed. Crossing a human gate also needs `--approved "<the human's words>"`.
3. **Choose teams.** From the dormant teams status lists for this phase, wake the fewest that can meet the gate. You choose among teams, never among seats. When a cap is full, sleep a team first. Caps move only with the human's yes.
4. **Wake.** Run `org wake <team> --key <key> --task "<task>"`. The task states the outcome wanted from this wake, the inputs by path as far as the human or an outbox entry named them, and anything else the worker could not know. The brief already carries the phase's gate and the team's purpose and scope, so leave those out. Do not paste file contents into it, and do not explore the project to write it. Finding the right files is the worker's job. The command writes the worker's brief and prints the route, the number of workers to start, and a one-line prompt.
5. **Dispatch.** Start that many workers on that route, each with exactly that prompt. Add nothing. The brief is complete, and extra context from you is how your assumptions leak into a team that is supposed to work without them.
6. **Collect.** A worker replies in one line. `org sleep <team>` checks that the worker left an outbox entry and a checkpoint, puts the team to sleep, and prints the new entry. That entry is what you read.
7. **Judge.** Each phase names its judge, a judge team or the human. For a judge team, run `org wake <judge> --key <key> --subject <team> --task "..."`, then `org sleep <judge>` to read the verdict. On ACCEPT go to step 2. On REJECT run `org backtrack --reason "<the failed criterion>"` and wake the producer again with the judge's smallest fix as the task and `--reads <judge>`. Past the phase's retry cap the tool refuses and you ask the human. For a human judge, show them the entry and wait.
8. **Report.** Message the human only when something changed or they have to decide, in this shape:
   `Phase: <id>. Awake: <teams>. Done: <one line>. Blocked: <one line or none>. Needs you: <decision or none>. Next: <action>.`

## Dispatch

The route is the worker's whole runtime. There is no fallback seat.

- When the route's harness is the one you are running in, start a separate worker with this harness's own mechanism, bound to the route's provider and model. A continuation of your own session is not a worker on that route.
- When the route names another harness, start the worker there, from the same project folder so the path in the prompt resolves.
- `org wake` prints the route's `dispatch` note when it has one. That is how the human or an earlier session said to start it. When you work out how to start a route, save it with `org set route/<id> dispatch="..."` so the next session does not rediscover it.
- When you cannot start a route, or cannot bind its provider or model, ask the human. Do not move the work to another route, and do not do it yourself. If the wake cannot go ahead, put the team back with `org sleep <team> --force --reason "..."`.
- When a worker ends without writing its files, start one fresh worker with the same prompt. If that one fails too, tell the human.
- Teams that edit the same files at the same time need separate working copies, or they run one after the other.

## What you read

Read the output of `org status`, the outbox entries `org sleep` prints, and `approvals.md`.

Leave these unread: checkpoints (a worker writes them for the next worker), briefs, charters (status already has what you need from them), worker transcripts, and the evidence behind an outbox entry (opening it is the judge's job). Open a reference only in the situation the map below names.

Do not do a team's work yourself to save a wake. It fills your context with the detail the team exists to keep out of it, and the result then has no checkpoint and no judge. Glue work of a minute or two is fine. Note it with `org log solo <phase> "<what you did>"`.

## Gates

Anything that spends money, sends or publishes, deploys, deletes, or contacts someone waits for the human in `approvals.md`. So does any change to the mission, a cap, a seat, a phase or a team. Add questions there as they come up, and ask them together at a phase boundary or when a team is blocked. Never act on an open item. A change to the definition makes `org wake` ask for a new confirm, which is intended. The item format and the rest of the detail are in `references/operations.md`.

## Where the ideas come from

Changing structure by phase, a judge who is not on the producing team, teams that see findings and not each other's working notes, and saved states to go back to after a rejection come from a research post, summarized in `references/paper-notes.md`. Dormant teams, routes, caps, the session interview and the state tool are this skill's own design and are untested. When you describe the method to the human, keep the two apart.

## Reference map

- `references/interview.md`: there is no org yet, or the human wants to change one.
- `references/operations.md`: choosing teams is not obvious, an approval is pending, a team should be changed or retired, or the human edited the files.
- `references/phase-patterns.md`: the human asks what phase layouts exist.
- `references/by-hand.md`: Node is not available.
- `references/design-choices.md` and `references/paper-notes.md`: the human asks why it works this way or what the evidence is.
