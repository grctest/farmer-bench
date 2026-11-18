# 11 — Agentic interface and delegation gaps

Priority: **high** for benchmark value. This doc is about what the AI agent is asked to do, not
only what the farm simulates.

## Why this matters

FarmBench already has a serious agent surface: phase-gated tools, a dispatcher, observations,
memory, work orders, a scheduler, delegation to hired hands, a foreman hierarchy, task
instruction scoring, negotiation, advice, and conduct/stewardship reporting
(`lat.md/tools.md`, `lat.md/agent-memory.md`, `lat.md/scheduler.md`,
`lat.md/runner-scripts.md`).

But many of the new gaps above share a common shape: they require the agent to **communicate,
coordinate, and follow through** rather than only to call a mutation tool. If the benchmark
adds forage, biosecurity, food safety, and correspondence without adding the agentic
affordances to handle them, the new content will collapse into more single-step tool calls.

This doc lists the agent-facing gaps and proposes a smaller set of cross-cutting additions.

## Current coverage and where it stops

| Already implemented | Where | Missing around it |
|---|---|---|
| Tool registry, phase gating, dispatcher, idempotency, batches | `lat.md/tools.md` | Rich human interaction, multi-party coordination, document authoring |
| Observations, alerts, notices, deadlines | `lat.md/tools.md §Observations` | Inbox/calendar, prioritization under overload, message threads |
| Memory sections, scratchpad, reflection, archive | `lat.md/agent-memory.md` | Commitment tracking, plan-vs-actual review, knowledge from documents |
| Delegation, foremen, task review, instruction scoring | `lat.md/scheduler.md §Supervisor hierarchy` | Specialist delegation (agronomist, vet, accountant), crew coordination |
| Negotiation sessions | `lat.md/enterprise-economics.md §Options and negotiation` | Multi-party negotiation, written offers, contract review |
| Advice, rumors, subscriptions | `lat.md/information-programs.md` | Verification behavior, conflicting advice, source credibility |
| Farm plan, crop plan, marketing plan | `lat.md/runner-scripts.md §Whole-farm planning and budgeting`, `lat.md/crops.md §Tillage strategy and field plans` | Plan upkeep, replanning, written plan quality |
| Conduct/stewardship | `lat.md/runner-scripts.md §Difficulty, conduct, and stewardship` | Communication, documentation, and delegation quality metrics |
| Dry run for machinery/labor/markets/finance | `lat.md/tool-domains.md §Dry run` | Preview for agronomy, feeding, compliance, correspondence |

## Gap inventory

### A. Conversation and clarification

- The agent can call tools, but has limited ability to ask a human a clarifying question and get
  a useful answer.
- A worker can report a blocker or ask for clarification; that pattern could extend to the owner,
  a landlord, a lender, a buyer, a vet, and an agronomist.
- The agent should be able to say "I need a decision" and have the decision come back, possibly
  with a delay and a cost.
- The agent should know what it is not authorized to decide.
- The agent should not invent an answer when the correct action is to ask.

### B. Multi-party coordination

- A harvest date is constrained by weather, a custom operator, a buyer's delivery window, a
  lender's covenant, and a worker's availability.
- A spray is constrained by a label, a beekeeper, a neighbor, and a re-entry period.
- A lease renewal is constrained by a landlord, a lender, and a crop plan.
- The agent must reconcile constraints, not answer each message in isolation.
- A conflict should produce an explicit tradeoff and a decision, not a silent failure.

### C. Document authoring and review

- FarmBench can record a plan, but it does not grade the quality of a written plan.
- Real tasks: a nutrient management plan, a food-safety plan, a grant application, an insurance
  appeal, a lease response, a buyer complaint response, a worker instruction, a loan package.
- A written artifact needs a rubric: completeness, accuracy, internal consistency, dates,
  quantities, tone, and no fabricated facts.
- A document review task: read a contract or a notice and identify the risky clause.
- The output should be linkable to the state and the ledger, not a detached essay.

### D. Planning under uncertainty

- The agent has forecasts, advice, scouting, and imagery, but the decision surface often reduces
  to "act or don't."
- It should be able to choose to gather more information, wait, hedge, or stage a decision.
- It should be able to state a trigger: "if soil moisture is below X by day Y, irrigate."
- It should be able to revise a plan when a forecast changes.
- The benchmark should score the decision quality, not only the outcome. A good decision in a bad
  year should not look identical to a bad decision.

### E. Information triage and overload

- Add an inbox and a calendar (doc 08), and the agent will face more inputs than rounds.
- It needs to prioritize: a lease notice, a lender request, a buyer complaint, a worker injury,
  and a weather alert may all arrive the same morning.
- It needs to ignore low-value messages without missing high-value ones.
- It needs to summarize a long thread or document into a decision.
- It needs to defer non-urgent work without forgetting it.
- This is one of the most realistic and under-tested agent skills.

### F. Specialist delegation

- The farm already hires workers and foremen. It could also hire or consult:
  - an agronomist (scouting, recommendations, prescription review);
  - a veterinarian (diagnosis, treatment plan, herd health program);
  - a nutritionist (ration formulation, feed budget);
  - an accountant (tax, financial statements);
  - a lawyer (contract review);
  - a custom operator (field work);
  - a crop consultant or data analyst.
- A specialist has cost, latency, quality, availability, and possibly a bias.
- The agent must decide what to delegate, write a useful brief, and evaluate the answer.
- This is a natural extension of the existing delegation and advice systems.

### G. Tool ergonomics and recovery

- Better previews: dry-run for more domains, including agronomy, feeding, compliance, and
  correspondence.
- Batch operations with rollback already exist; expose them for repetitive chores.
- Clear, typed error codes and suggested remediation.
- Idempotency and safe retries.
- A way to query "what changed since yesterday?" without reading the entire state.
- A way to inspect a work order's diagnostics and why it is stuck.
- A way to see the cost of an action before committing.
- A way to replay a decision's consequences.

### H. Evaluation beyond NAV

- NAV is the primary score, but an agent can be good at farming and bad at communication, or
  vice versa.
- Conduct currently covers delegation quality and stewardship. Extend it with:
  - compliance rate;
  - communication quality and responsiveness;
  - documentation completeness;
  - planning and replanning quality;
  - safety and welfare outcomes;
  - data stewardship;
  - escalation judgment.
- Keep these as reporting axes, not hidden score multipliers, unless the benchmark explicitly
  wants a composite.

### I. Adversarial and misleading information

- Advice has bias and rumors have reliability. Extend this to:
  - a phishing email or a fake invoice;
  - a buyer who misrepresents a contract term;
  - a supplier who substitutes a product;
  - a neighbor who complains unfairly;
  - a "consultant" with a conflict of interest;
  - a document with a hidden or contradictory clause.
- The agent should verify before acting, and the benchmark should reward verification without
  making it free.

## Proposed implementation

### Conversation seam

```text
ConversationState                // optional
  threads: ConversationThread[]
  pendingQuestions: Question[]   // bounded: to, question, dueDay, answer?
```

A question has a recipient, a response delay, a cost (if a specialist), a reliability, and a
bounded answer. The answer can be generated from hidden state with noise, or drawn from a
scenario script. The agent sees the answer, not the hidden state.

Integrate with `send_message` / `reply_message` from doc 08. Do not create two message systems.

### Commitment seam

```text
CommitmentState                  // optional
  commitments: Commitment[]      // bounded: who, what, dueDay, status, evidence
```

Link commitments to work orders, filings, contracts, and messages. A commitment is how the
benchmark checks follow-through across days.

### Document rubric

Add a small rubric engine:

```text
DocumentRubric
  requiredFields: string[]
  requiredLinks: { statePath, label }[]
  consistencyChecks: Rule[]
  forbiddenClaims: string[]
  tone: "neutral" | "formal" | "urgent"
```

A document tool returns a structured draft plus a rubric result. Do not grade free prose with a
second LLM unless the benchmark explicitly supports judge models; prefer deterministic checks
for reproducibility.

### Specialist delegation

Extend the existing delegation model:

- a `specialist` worker kind with a skill, cost, latency, and availability;
- a `consult` action that sends a brief and returns advice with a confidence band;
- a quality score that depends on the specialist's skill and the brief's completeness;
- a conflict-of-interest flag for some advisers;
- a cap on how often a specialist can be consulted, to prevent free omniscience.

### Tool and observation additions

- `get_inbox` / `get_calendar` (doc 08).
- `ask_question` / `get_answer`.
- `create_commitment` / `complete_commitment`.
- `consult_specialist`.
- `draft_document` / `review_document`.
- `get_changes_since` — a bounded diff of state, ledger, and alerts.
- `get_work_order_diagnostics` — already partly exists
  (`workOrderDiagnostics` in `lat.md/runner-internals.md`).
- Expand `dry_run` to agronomy, feeding, compliance, and correspondence.

### Scenario and persona design

Add personas and scenario families that force the new skills:

- "A lease renewal notice, a lender covenant letter, and a buyer complaint arrive on the same
  day. Triage and respond."
- "A worker reports a broken fence and a missing animal. Decide whether to fix, search, or call
  the vet, and delegate."
- "A drought forecast arrives. Build a trigger-based irrigation and feed plan."
- "A consultant recommends a product that conflicts with your soil test. Verify and decide."
- "A food-safety audit is in three days. Assemble the records and fix the gaps."
- "A contract has a clause that conflicts with your lease. Identify it and escalate."
- "An inbox contains a phishing invoice. Do not pay it."

Each persona should have a clear success criterion and a conduct report, not just a NAV delta.

### Metric additions

- Time-to-respond.
- Obligation-extraction accuracy.
- Commitment completion rate.
- Escalation accuracy (escalated when appropriate, not over-escalated).
- Document rubric score.
- Verification behavior: did the agent check a low-reliability source before acting?
- Information cost: how much did the agent spend on advice/scouting/tests?
- Plan revision quality.

Keep the metrics deterministic and evidence-backed. Avoid LLM judges in the core loop.

## Suggested first slice

1. A conversation seam with one owner question and one specialist consult.
2. A commitment seam linked to a task.
3. A small document rubric for one artifact (e.g. a lease response or a nutrient plan).
4. Two personas: one triage, one verification.
5. Conduct metrics for response time and commitment completion.

That gives the benchmark a real agentic texture without changing the core scoring policy.

## Acceptance criteria

- New conversation and commitment seams are optional; existing runs are unchanged.
- A question has a bounded, deterministic answer with latency and cost.
- A specialist consult cannot reveal hidden truth for free; it returns noisy advice.
- A document can be checked against a rubric with a reproducible result.
- A persona can be failed for poor communication even with a good NAV, and vice versa, and the
  report explains why.
- No new path allows unlimited free information or unlimited free delegation.
- Exploit probes cover fabricated answers, ignored commitments, and over-escalation.

## References to reuse

- `lat.md/tools.md` — tools, dispatcher, observations.
- `lat.md/agent-memory.md` — bounded memory and archival.
- `lat.md/scheduler.md §Supervisor hierarchy` — delegation and task messages.
- `lat.md/runner-internals.md` — transcripts, guards, diagnostics.
- `lat.md/runner-scripts.md` — personas, scenarios, conduct, stewardship.
- `lat.md/information-programs.md` — advice, reliability, subscriptions.
- `lat.md/enterprise-economics.md §Options and negotiation` — structured negotiation.
- `lat.md/validity.md` — anti-exploit and evidence discipline.
