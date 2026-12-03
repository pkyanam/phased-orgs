# Paper notes

Source: "The New Science of Managing Agents" (Agent Management Science, AMS), ASRI Research, Dec 1, 2026. Authors: Lattimer, Chong, Nandi, Li, Soylu, Yu, Sun, Manning, Karunakaran, Shi (Northeastern, Stanford). https://agent-sciences.org/blog/ams/

Code and logs linked from the post: https://github.com/agent-sciences/systems (example workflows), https://github.com/agent-sciences/builder, https://github.com/agent-sciences/agent-management-science-results, https://github.com/shepherd-agents/shepherd (runtime for inspectable, reversible agent runs).

This file was written from the page text. Numbers are quoted from the page.

## What the paper claims

1. **Phased prover.** Four steps: decoupled exploration, coupled proving (isolated team of four), independent judge, backtracking on rejection. Quote: "a system that reorganizes its agents across different phases of problem-solving". Sequential search is credited to Mihm et al.: "one candidate is tested at a time".
2. **Result.** 23 hardest ArXivMath problems (Sep and Oct 2026 splits), GPT-6.1 Sol at medium effort. "a swarm of independent agents solves 35% of the problems, the coupled prover alone solves 57%, and our full system solves 78%."
3. **Groupthink.** Eight Qwen3.5-9B agents, 25 MathArena problems. Pairs giving the same wrong answer: 11% independent, 25% with 25% peer reading, 33% reading every turn. Pairs both correct: 28%, 32%, 44%.
4. **No best structure.** Ten GPT-6 Luna agents, 18 ProgramLab tasks. One group of ten beat two groups of five on 14 tasks, lost on four. Spread "from +13.1 points in favor of the coupled team to -6.5 points". Proposed "a no-free-lunch theorem for agentic systems".
5. **Learning is hard.** Of 150 optimizer edits that beat their parent, "only 22% still scored at least one standard error higher on re-evaluation" (71% within one standard error, 7% worse). Called winner's curse.
6. **Agents differ from people.** Same-model agents "make the same mistakes", they "tend to agree with what they are told, even when it is wrong", they work reliably only on shorter tasks, and often do not carry learning across tasks even with memory.
7. **Autoresearch is not enough.** Searching for agent organizations automatically is hard because of a vast design space, limited evidence, noisy experiments and domain dependence.
8. **Open questions include** "Q1 When does adding another agent help?" and "Q5 Which properties of a task predict the best structure?" The paper says these are unanswered.

## What the paper does not claim

- Nothing about dormant teams, waking teams on demand, routing between teams, or a mixture-of-experts structure. "Phases" means steps of one problem-solving loop, run in order and repeated.
- Nothing about humans in the loop as a mechanism. The judge is an agent.
- No cost analysis of the prover.
- No agent-count limits or scaling law (it lists this as open question Q1).

## Evidence quality

- The 78% result is 23 problems, one model, one benchmark, one prover. 18 of 23 problems is about 78%, 8 of 23 about 35%. Small sample, no confidence interval on the page.
- The 35% baseline is "a swarm of independent agents", not the strongest alternative. The 57% middle arm is the fairer comparison for the other phases.
- Groupthink figures are pairwise rates, not team accuracy. The page says so.
- Several "preliminary validations" use tiny toy setups (20 prompts, 2 microapps, 40 edits) with 7B models.
- The page notes that records do not link the ProgramLab settings to individual tasks, and that the experiment "does not establish which task characteristics determine the better structure".
- It is a blog post by the group. The page names its sources (e.g. March 1991, Mihm et al. 2010, Knudsen and Levinthal 2007, Mouret and Clune 2015) but this skill did not fetch those.
- Math proving has a clear answer check. Phase gating may behave differently where "correct" is fuzzy.

## Related work fetched while building this skill

- Cursor, "Scaling long-running autonomous coding" (Jan 14, 2026), https://cursor.com/blog/scaling-agents. Flat self-coordination with locks failed. Agents without hierarchy became risk-averse. Planners and workers with a judge at the end of each cycle worked. "The right amount of structure is somewhere in the middle." They still needed "periodic fresh starts to combat drift and tunnel vision." Also: "The best system is often simpler than you'd expect."
- Anthropic, "How we built our multi-agent research system" (Jun 13, 2025), https://www.anthropic.com/engineering/multi-agent-research-system. Lead plus subagents beat a single agent by 90.2% on their internal research eval. "multi-agent systems use about 15× more tokens than chats". Effort scaling rules in prompts: one agent for simple facts, 2 to 4 subagents for comparisons, more than 10 for complex research. Subagents write outputs to files and pass references. Resume from where an agent stopped instead of restarting.
- Fedus, Zoph, Shazeer, Switch Transformers (2021), https://arxiv.org/abs/2101.03961. Sparse activation: "select different parameters for each incoming example", constant compute. Expert capacity is bounded by a capacity factor, and overflow tokens are dropped and passed on. One expert per token.
- Jiang et al., Mixtral of Experts (2023), https://arxiv.org/abs/2401.04088. A router picks two of eight experts per token per layer. "each token has access to 47B parameters, but only uses 13B active parameters".
- Agent Skills format, https://agentskills.io/specification. Used for this skill's layout.
