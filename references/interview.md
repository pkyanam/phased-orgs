# Session interview [D]

Run this at the start of every session, and the first time this skill is invoked in that session. The rule that makes it mandatory is in `SKILL.md` under "Interview first". This file is the question order.

Use the harness's structured question tool when it has one. That tool is often named Ask. Use it for every item below. One decision at a time unless the tool itself accepts several. Wait for the answer. Do not write an answer in the same turn.

If that tool is not available, ask in the conversation in the same shape and end the turn. Continue only after the human has answered.

Do not invent options. Do not recommend a harness, a provider, or a model, including the one running these instructions. Do not list products the human has not already named. Store their words as they said them.

Placeholders are not answers: empty, `UNSET`, text in parentheses, `default`, `current`, `same as me`, `optional`, `TBD`.

## 1. Solo or org

Ask whether this work should be a phased org.

If they say one seat is enough, do not create or wake an org. Stop using this skill for the task.

## 2. Read what is already on disk

If `.phased-org/org.md` exists, read it, `routes/`, and the team charters before the next question. Show those values back. A file is not a decision for this session until the human says so.

If it does not exist, create it only after they have answered the steps below. Use `scripts/scaffold.mjs` or the templates. Pass only their answers. Leave every unanswered field as `UNSET`.

## 3. Identity

Ask, separately:

- Org name
- Mission, in one or two sentences, and what done looks like
- Who the human is

## 4. Orchestrator binding

The orchestrator is the seat that runs the loop. It is not implied by whichever agent is reading this skill.

Ask, separately, each as an open question:

- Which harness runs the orchestrator
- Which provider
- Which model

Then ask whether this session is that seat.

- If yes, write `orchestrator_here: true`. You may run the loop only after the rest of this interview is confirmed.
- If no, write `orchestrator_here: false`. Save the org if they still want it saved, then stop. Do not wake anyone from this session. Ask how this session should hand the folder to that seat, and do only the handoff they describe. If they describe none, stop anyway.

## 5. Worker routes

A route is one harness, one provider, and one model. It is the only legal way to start a worker. Teams may sit on different routes, so the orchestrator can send work to other harnesses, providers, and models than its own. You do not pick those combinations.

Ask whether any worker should run, including workers on a different harness, provider, or model from the orchestrator.

If they want no workers, write no routes and no teams. The orchestrator they named does the work, and only when `orchestrator_here` is true.

If they want workers, ask how many routes. Then for each route ask:

- an id they choose (kebab-case). If they have no preference, ask them for one. Do not invent a name
- harness
- provider
- model
- what this route is for

Two teams may share a route. A different model, provider, or harness is a different route, and only the human adds it. Write `routes/<id>.md` from `assets/templates/route.md`.

## 6. Phases and teams

Ask for the phases in order. You may describe the shapes in `references/phase-patterns.md` as shapes and ask which one they want. If they are unsure, ask. Do not choose one, including by starting with the cheaper shape.

For each team ask:

- id and name
- phase
- kind: explore, build, prove, judge, ops, research, or other
- which route id
- size, only when they want more than one worker

Ask whether a judge, if they want one, uses a different route from the producers. Record the answer they give. Do not move the judge yourself.

## 7. Caps

Ask, separately. Do not suggest a number:

- max active teams
- max workers total
- wake budget, in tokens, time, or money, and what should happen when it is hit

## 8. Confirm

Through the question tool, read the org back in a short list: name, mission, human, orchestrator binding, whether this session is that seat, each route, each phase, each team and its route, and the caps. Ask them to confirm, or to name the field to change.

On a change, fix that field and confirm again.

On a clear yes:

- set `defined: true`
- set `confirmed` to today's date
- append `DATE | confirm | org | session confirmed | cap n/N`

Anything other than a clear yes leaves `defined: false`. Do not start the loop.

## Required before the loop

`scripts/status.mjs --check` exits 1 until all of these hold. A failure sends you back to this interview. It does not authorize you to fill the gap.

| Where | Required |
|---|---|
| `org.md` | `name`, `human`, mission, `max_active_teams`, `max_workers_total`, `wake_budget`, `orchestrator_harness`, `orchestrator_provider`, `orchestrator_model` |
| `org.md` | `defined: true` and `orchestrator_here: true` |
| each `routes/<id>.md` | `harness`, `provider`, `model` |
| each team that is not retired | `route` points at a route file whose three fields are set |
