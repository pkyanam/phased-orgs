# Interview: define or change an org

Use this when there is no `.phased-org/org.md`, or when the human wants to change the one on disk. For a change, ask only the round that covers it, then go to round 6. The rules on how to ask are in `SKILL.md` under "Each session". The one that matters most here: you never choose, recommend or default a harness, a provider or a model, and placeholders (`UNSET`, empty, "default", "current", "same as you") are not answers.

Before the first question, read the message that started the skill. Whatever the human already said there is answered. Ask for the rest in the rounds below, one question-tool call per round where the tool takes several questions at once. `org` stands for `node <this skill's folder>/scripts/org.mjs`.

Creating the org's files is part of the interview. From round 2 on, write each round's answers as soon as you have them. Anything not yet answered stays `UNSET`, and `org confirm` refuses while any required field is unset.

## 1. Identity

- Org name
- Mission in one or two sentences, including what done looks like
- Who the human is

## 2. The orchestrator seat

The orchestrator is the seat that runs the loop. Being the agent that is reading this does not make you it.

- Which harness, which provider and which model run the orchestrator
- Whether this session is that seat

If they say this session is that seat and you know that your own harness, provider or model is different from what they named, say so once and let them decide. That is reporting a mismatch. It is not choosing a seat.

Write rounds 1 and 2 with `org init --name … --human … --mission … --harness … --provider … --model …`. The folder has to exist before routes, phases and teams can be added.

## 3. Worker routes

A route is one harness, one provider and one model. It is the only way a worker gets started. Teams can sit on different routes, so the orchestrator can send work to harnesses, providers and models other than its own.

Ask whether any work should go to workers, and on which seats. For each route:

- an id the human chooses, in kebab-case
- harness, provider, model
- what the route is for

Two teams can share a route. A different harness, provider or model is a different route. Write each with `org add-route <id> --harness … --provider … --model … --purpose …`.

Then check whether this session can start each route. Look for a tool or command in your harness that starts a separate agent on a chosen provider and model, or that launches the route's harness. If you find one, record it with `org set route/<id> dispatch="…"`. If you find none, ask the human how a worker on that route is started from here. A route that still cannot be started goes into the confirm question in round 6 by name, so the human decides whether to go on, fix it, or drop it. Do not swap it for a route you can start.

With no worker routes there are no teams. The orchestrator seat does the work, and only when this session is that seat.

## 4. Phases and teams

Ask for the phases in order. If the human asks what shapes exist, describe the ones in `references/phase-patterns.md` and let them choose. For each phase:

- an id
- the exit gate: what must be true for the phase to be finished, written so that someone who did not do the work can check it. "The build works" is not checkable. "`npm test` passes and the diff touches only `src/billing`" is. When the human gives a vague gate, ask what you would look at to tell.
- who judges it: a judge team, or the human
- how many times a rejected result may be retried before you come back to them
- whether the human wants to approve before the phase starts or after it ends

For each team:

- an id, and a name if they want one
- which phases it serves
- kind: explore, build, prove, judge, ops, research or other
- which route it runs on
- its purpose in one line: what it hands back
- anything it must not touch
- size, and whether its workers share notes (coupled) or work independently, only when they want more than one worker

When there is a judge team and the human has not said which route it runs on, ask, and mention that it can be a different route from the teams it judges. Which one is their call. A judge team has to list every phase it judges.

Write them with:
`org add-team <id> --phases a,b --kind … --route … --purpose "…" [--out "…"] [--size N] [--coupled]`
`org add-phase <id> --order N --exit "…" --judge <team|human> --retries N [--gate-before] [--gate-after]`

## 5. Caps

Ask for each, and do not suggest a number:

- how many teams may be awake at once
- how many workers in total
- the budget for one wake, in tokens, time or money

Write them with `org set org max_active_teams=N max_workers_total=N wake_budget="…"`. When the human gave the caps before `init` ran, `init` takes them as `--max-teams`, `--max-workers` and `--budget`.

## 6. Confirm

Run `org status --full` and show the human the roster it prints, with its notes and any route you could not start. Ask them to confirm it, or to name what to change. On a change, fix that field and show it again.

On a clear yes, run `org confirm --here yes|no --said "<their reply>"`. Anything short of a clear yes leaves the org unconfirmed, and nothing wakes.

When this session is not the orchestrator seat, the files are saved and you stop. Ask how the human wants the folder handed to that seat, and do only the handoff they describe.
