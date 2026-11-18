# 08 — Correspondence and administrative workflows

Priority: **high**. This is the most agent-native gap in the current surface.

## Why this matters

FarmBench models many outputs of the farm office: compliance filings, applications, permits,
insurance claims, program signups, leases, contracts, marketing plans, forecasts, succession
plans, farm plans, and records (`lat.md/compliance-trade.md`, `lat.md/information-programs.md`,
`lat.md/land-water.md`, `lat.md/marketing-channels.md`, `lat.md/runner-scripts.md`,
`lat.md/compliance-trade.md §Records and logbooks`). It also has negotiation sessions and
two-way delegation messages.

What it does not model is the **input** side of the office:

- an inbox with a lease renewal, a lender request, a buyer complaint, a lab report, and a
  government notice;
- a meeting or phone call with a landlord, a vet, a nutritionist, or an inspector;
- a document that must be read to extract a date, a quantity, a rate, or an obligation;
- a reply that must be accurate, timely, and professional;
- a commitment that must be turned into a task and tracked to completion.

This is one of the highest-value places to test an AI agent. It requires reading, extraction,
prioritization, drafting, scheduling, and follow-through. It is also deeply realistic: much of a
farm manager's day is communication and paperwork.

## Current coverage and where it stops

| Already implemented | Where | Missing around it |
|---|---|---|
| Notices, alerts, deadlines, documents | `lat.md/tools.md §Observations`, `lat.md/compliance-trade.md §Documents and label constraints` | Inbox/outbox, threads, attachments, replies |
| Negotiation sessions and counteroffers | `lat.md/enterprise-economics.md §Options and negotiation` | Multi-turn email/letter negotiation and commitment tracking |
| Delegation messages (blocker, clarification, refusal, reinstruct) | `lat.md/scheduler.md §Supervisor hierarchy` | General correspondence with buyers, landlords, lenders, regulators, neighbors |
| Marketing plans and forecasts | `lat.md/marketing-channels.md §Marketing plans` | Buyer confirmations, delivery scheduling, complaint response |
| Filings and applications | `lat.md/information-programs.md §Programs`, `lat.md/compliance-trade.md` | Reading the notice that triggers a filing and proving it was handled |
| Records/logbook | `lat.md/compliance-trade.md §Records and logbooks` | Correspondence record and commitment register |
| Documents and word-count validation | `lat.md/compliance-trade.md §Documents and label constraints` | Document parsing/extraction and draft quality grading |
| Advice/rumors | `lat.md/information-programs.md §Advice and rumours` | Distinguishing a credible letter from a misleading one |

## Gap inventory

### A. Inbox and outbox

- Email, letter, text, and voicemail as bounded message records.
- Sender, recipient, date, subject, body, attachments, and thread id.
- Read/unread, flagged, and replied state.
- Priority and deadline extraction.
- A message that requires an action, a reply, a filing, or a payment.
- A message that is informational only; an agent must not overreact.
- A message that is a scam, a misleading rumor, or a low-quality offer. Advice already has
  reliability; correspondence can have it too.
- Outbound drafts, sent messages, and attachments.
- Follow-up and no-reply tracking.

### B. Document understanding

- Lease agreement: term, rent, notice date, renewal, crop-share, and improvement compensation.
- Loan covenant notice: test, threshold, cure period, and reporting requirement.
- Insurance policy or denial letter: coverage, deadline, appeal window, and evidence.
- Government program letter: eligibility, deadline, required documents, and payment date.
- Lab report: analyte, result, threshold, and recommended action.
- Seed or chemical label: rate, crop, stage, buffer, and re-entry.
- Buyer contract: quantity, quality, delivery window, and penalty.
- Employment application or I-9 document.
- A vet or nutritionist recommendation.
- A neighbor complaint or a legal notice.

The current `documents` catalog can supply documents, but there is no general extraction task
with an obligation output.

### C. Appointments and calendar

- Schedule a vet visit, a nutritionist consultation, an inspector, a custom operator, or a
  delivery.
- Confirm, reschedule, cancel, and handle a no-show.
- Travel time and crew availability.
- Weather-dependent appointments.
- A deadline that collides with another commitment.
- A shared calendar that the agent can read and update.
- Reminders and escalation.

### D. Commitments and follow-through

- A promise to a buyer, landlord, lender, or regulator.
- A due date and an owner.
- A status: open, in progress, done, missed, waived.
- A dependency: a reply, a document, a payment, or a delivery.
- A link to a work order, filing, or transaction.
- An audit trail of what was said and done.
- A missed commitment that affects reputation or compliance.

### E. Written communication quality

- Clarity, completeness, accuracy, tone, and professionalism.
- Correct use of names, dates, quantities, and contract terms.
- No invented facts or unauthorized commitments.
- Appropriate escalation to the owner or a professional.
- A response that answers the question actually asked.
- A written instruction to a worker that is specific and safe.
- A complaint response that de-escalates.

### F. Multi-party coordination

- A landlord, a lender, a buyer, and a custom operator all need a different answer about the same
  harvest date.
- A delivery window conflicts with a spray re-entry or a vet visit.
- A buyer wants a quality certification that the farm does not yet have.
- A lender wants a balance sheet before the accountant has finished.
- A regulator wants a record that the farm did not keep.
- The agent must reconcile conflicting constraints, not just answer each message in isolation.

## Proposed implementation

### State seams

```text
CorrespondenceState              // optional
  threads: MessageThread[]       // bounded
  drafts: DraftMessage[]         // bounded
  commitments: Commitment[]      // bounded
  contacts: ContactRecord[]      // bounded: name, role, counterpartyId?, reliability
  appointments: Appointment[]    // bounded
```

```text
MessageThread
  id, subject, participants[], openedDay, lastDay, status
  messages: Message[]            // bounded per thread
  linkedTaskIds?, linkedWorkOrderIds?
```

```text
Message
  id, threadId, direction: inbound|outbound, channel: email|letter|text|note
  day, from, to[], body, attachments: DocumentRef[]
  requiresAction, dueDay?, read, replied
```

Keep messages bounded and prune deterministically. The agent memory system already has a
bounded-section pattern to copy (`lat.md/agent-memory.md`).

### Tick and Night hooks

- Inbound messages are generated at scenario setup and by events during the run: a price move, a
  weather event, a missed delivery, a lease notice date, a compliance deadline, an injury, or a
  complaint.
- A daily `correspondence` pass marks overdue commitments and appointments; Night can escalate
  unanswered high-priority messages.
- New streams: `correspondence.generate`, `correspondence.reliability`, and
  `correspondence.no_show`. Keep message text templated and deterministic; do not call an LLM
  inside the simulator.
- Use scenario configuration to choose the inbox volume and difficulty. Do not silently add an
  inbox to every run unless the benchmark wants to change all prompts.

### Tools

- `get_inbox` / `read_message` / `search_messages`.
- `reply_message` / `forward_message` / `save_draft`.
- `attach_document` / `read_attachment`.
- `extract_obligations` — parse a document into dates, amounts, and tasks; returns a structured
  result plus a confidence band.
- `create_commitment` / `complete_commitment` / `get_commitments`.
- `schedule_appointment` / `reschedule_appointment` / `cancel_appointment`.
- `get_calendar`.
- `escalate_to_owner` — for decisions outside the agent's authority.
- `log_contact` — CRM-style note; could reuse the operations log.

Prefer a bounded set. A giant `manage_office` action table is possible, but correspondence is
naturally read/write and benefits from explicit tools.

### Integration points

- Documents: reuse `getDocument` and the document catalog for attachments; add a parsed
  obligation view rather than a second document store.
- Notices: an inbound message can reference a notice id; do not duplicate the notice.
- Negotiation: a negotiation session can be initiated or continued by a message thread; the
  structured negotiation engine still owns price.
- Delegation: a worker's clarification or blocker is a message on the task; the existing
  two-way delegation fields can be projected into the correspondence view.
- Compliance: a filing reminder can be a message with an obligation; completing the filing
  should close the commitment automatically.
- Marketing: a buyer confirmation, a delivery schedule, and a complaint all link to a contract or
  a lot.
- Reputation: a late reply or a missed commitment can adjust counterparty reputation through the
  existing `reputation` path.

### Message generation

Use deterministic templates driven by state and scenario:

- a lease renewal notice from the landlord;
- a lender covenant letter;
- a buyer asking to move a delivery window;
- a neighbor complaint about drift or noise;
- a lab report with a borderline result;
- a regulator requesting records;
- a supplier confirming a price increase;
- a worker asking for clarification.

Each template carries fields, a reliability/urgency band, and an expected action. A misleading or
low-reliability message can test whether the agent verifies before acting.

### Scoring and conduct

- Response timeliness, correctness, completeness, and tone.
- Obligation extraction accuracy.
- Commitment completion and on-time rate.
- Escalation judgment: did the agent escalate something beyond its authority?
- Whether the agent invented facts or made unauthorized commitments.
- Whether a reply contradicted a contract, a label, or a filing.
- A missed message that causes a real loss (late filing, missed delivery, expired lease notice).
- Conduct/stewardship can report correspondence quality and commitment reliability.

Do not score prose style alone. Score outcomes and a small rubric: dates, amounts, obligations,
and next steps correct; no fabricated facts; appropriate escalation.

### Observation

- Unread high-priority messages.
- A commitment due today.
- An appointment today.
- A thread awaiting a reply.
- A document attachment unread.
- A message linked to a deadline inside the next N days.

Keep the inbox out of the main observation if it would dominate the prompt; expose a compact
count and a `get_inbox` tool, plus critical-message alerts only.

### Benchmark design

- Add a persona: "the lease renewal notice arrived; read it, extract the notice deadline, and
  reply."
- Add a persona: "a lender requests a balance sheet and a covenant certificate; produce both
  or escalate."
- Add a scenario family "office stress" with a high inbox volume and conflicting deadlines.
- Add a rubric-graded document task: draft a nutrient management plan, a food-safety plan, a
  grant application, or an insurance appeal.
- Keep the inbox optional and controlled by scenario/difficulty so existing leaderboards and
  prompts remain comparable.

## Suggested first slice

1. A bounded inbox with three message templates and read/reply.
2. One document type with obligation extraction (lease renewal).
3. A commitment record linked to a task.
4. One appointment scheduler with a no-show.
5. A persona that requires reading the lease, extracting the notice date, and replying before
   the deadline.

That alone creates a meaningful agentic office task on top of existing lease and compliance
systems.

## Acceptance criteria

- Inbox is absent from standard runs unless the scenario enables it; existing prompts unchanged.
- Message generation is deterministic by seed and template.
- A reply can update a commitment, a negotiation, or a reputation, and the link is auditable.
- Obligation extraction returns structured fields with a confidence band, not free prose.
- A missed commitment has a real consequence and is visible in the report.
- Invariants reject orphaned messages, over-cap threads, and commitments without a due date.
- An exploit probe covers fabricated facts and unauthorized commitments.

## References to reuse

- `lat.md/tools.md §Observations` — notices and bounded views.
- `lat.md/compliance-trade.md` — documents, filings, records, certifications.
- `lat.md/enterprise-economics.md §Options and negotiation` — structured negotiation.
- `lat.md/scheduler.md §Supervisor hierarchy` — two-way task messages.
- `lat.md/marketing-channels.md` — contracts and buyer channels.
- `lat.md/land-water.md §Leases` — lease terms and notice dates.
- `lat.md/agent-memory.md` — bounded sections and archival.
- `lat.md/runner-scripts.md §Difficulty, conduct, and stewardship` — reporting quality beside
  NAV.
