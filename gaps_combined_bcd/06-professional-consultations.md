# 06 — Paid professional consultations and delayed third-party responses

**Priority: P1** · Merged from: gaps_b/11 (specialist delegation) + gaps_b/08 survivors (paid opinions, postal latency) + gaps_c/03 (vet calendar) · New per operator interest: union-rep help

The full farm-office simulation (inbox/outbox, document extraction, commitment tracking,
written replies, multi-party coordination) is excluded from this plan. Three things from
that world *are* worth having, because they create genuine agent decisions without an
office simulator: **paid expert opinions** (the farmer can buy a specialist's judgment),
**union-rep help** (labor-matter assistance with morale and grievance consequences), and
**snailmail latency** (third-party responses and lab results arrive days later — the agent
plans around the delay, there is no inbox to manage).

**Operator clarification (additive):** "snailmail" also means *physical letters that arrive
and must be opened, flagged, prioritized, and routed* — light triage, not an inbox. This doc
therefore ships in two halves without changing its standalone P1 status: **06a** (physical
letters + the shared latency rule) is a Wave-1 enabler consumed by docs 01/10/12; **06b**
(paid specialists) follows in Wave 3. All original content below applies unchanged to 06b.

## Why it matters

- **Bounded trust in experts**: a specialist has cost, latency, reliability, and possibly
  bias. The agent must decide what to delegate, write a useful brief, and evaluate the
  answer — and never get hidden truth for free.
- **Latency as gameplay**: a vet consult takes two days; a forage test a week; an appeal
  decision 60 days (insurance appeals already have such windows). Decisions must be made
  *before* the answer arrives, then lived with.
- **Labor relations**: a union rep can mediate a grievance or wage dispute, protecting
  morale and retention — a realistic small-farm lever that currently does not exist.
- **Physical mail as time-sensitive input (06a)**: a small number of letters arrive by post
  each season with a short, deterministic body and an implied action. The agent must open,
  flag, and route them to an *existing* engine tool; ignoring one lets a deadline pass. This
  is triage under load, not correspondence authoring.

## What exists today (do not rebuild)

- Advice sources with accuracy, bias, and graded quality; rumours with reliability
  (`lat.md/information-programs.md` §Advice and rumours) — the informational model to
  extend.
- Vet calls and birth assistance already exist as actions
  (`lat.md/livestock-systems.md` §Routine procedures); preventive-health diagnostics draw
  noisy results on the `health.treatment` stream
  (`lat.md/livestock-systems.md` §Preventive herd health).
- Contractor booking with quoted rates, cancellation penalties, and reputation-adjusted
  capacity (`lat.md/machinery-labor.md` §Contractor capacity) — the booking pattern.
- Instruction-quality grading (`lat.md/engine-support.md` §Timing and task assignment) —
  the pattern for grading the agent's brief.
- Insurance appeal windows with outcomes (`lat.md/information-programs.md` §Insurance) —
  an existing multi-day third-party response precedent.
- Negotiation sessions with seeded reservation prices
  (`lat.md/enterprise-economics.md` §Options and negotiation).

## What to build

### Specialist catalog

`SPECIALISTS.json`: vet, livestock nutritionist, agronomist/crop consultant, accountant
(tax-election advice), lawyer (contract-clause review), union/labour representative, and
extension educator. Each entry: consult fee, latency days, reliability/quality band,
availability, conflict-of-interest flag (a consultant paid by an input supplier can be
biased — reuse the advice-bias machinery), and a per-run consult cap per specialist (no
free omniscience).

### Consultation flow

- `consult_specialist`: the agent submits a brief (graded for completeness with the
  instruction-grading pattern); the reply is generated deterministically from templates
  over hidden state with noise on a new `consult.reliability` stream, and *arrives after
  the latency days* — postal/lab turnaround is part of the response, not an inbox the
  agent manages.
- A low-quality brief yields a vaguer answer; a biased specialist yields a skewed one.
  The agent sees the answer with a stated confidence band, never the hidden truth.
- `book_vet_visit`: a dated visit (the vet-calendar survivor) that consumes yard/muster
  crew labor on the day, performs skill-gated real work (pregnancy checks, treatment
  plans), and posts call-out fees. Booking weeks ahead mirrors contractor booking.
- `consult_union_rep`: for a grievance, safety concern, or wage dispute; a consult can
  resolve a morale hit, reduce resignation risk, or surface a labour-compliance fix
  before a filing penalty lands. Effects flow through existing morale/resignation/
  compliance paths.

### Delayed third-party responses (shared rule)

Where other workstreams produce third-party outputs — forage tests (doc 01), water tests
(doc 10), market reports (doc 12), insurance/appeal decisions — results arrive with seeded
turnaround days. This doc defines the shared latency rule; each consuming doc applies it
to its own records. No inbox, no message threads, no read/reply state.

### Physical letters and light triage (06a)

- Optional `letters` seam (part of the consultations state, bounded and canonically absent
  when unused): each mailed item has an arrival day, sender/type, a short deterministic body,
  a read/flagged state, and a `requiredAction` drawn from a closed vocabulary (`none`,
  `book_vet`, `pay_bill`, `file_existing_filing`, `escalate_to_owner`, `schedule_delivery`).
- Arrival days come from a new `mail.arrival` RNG stream addressed by seed/day/index; 2–5
  letters per season, scenario-gated so the default daily prompt is unchanged.
- Tools: `get_mail` (compact count + subject-like line), `open_letter` (one item, bounded
  body), `flag_letter` (priority), and `route_letter` (invoke the named existing tool with
  the letter's details as arguments). Routing never writes a reply, never extracts a
  structured obligation record, and never opens a thread.
- Example letters: a lab report by post, a supplier's price-change flyer, a union notice, a
  regulator's records request pointing at an already-modeled filing, a buyer's delivery-date
  confirmation. Low-reliability letters (a misleading flyer) test whether the agent verifies
  before routing — reuse the advice-reliability band from the specialist catalog.
- Triage is scored on **routing correctness and timeliness** (right existing tool, right
  deadline, no fabricated details), never on prose quality.

### Conduct metrics

Consult-usage quality (brief completeness, verification of low-reliability answers,
escalation of out-of-authority decisions) joins the conduct profile beside the existing
delegation quality (`lat.md/runner-scripts.md` §Difficulty, conduct, and stewardship). Mail
triage adds two bounded conduct signals from 06a: on-time routing rate and correct-escalation
rate; both are reported beside NAV, never multiplied into it.

## Out of scope here

Inbox/outbox, threads, attachments, drafts, replies, obligation extraction, commitment
registers, appointments calendars, multi-party coordination (all excluded); document
authoring and rubric grading (excluded with the office). The 06a letters seam is deliberately
*not* an inbox: bounded arrival count, no send, no reply, no thread state, and routing only
through tools that already exist elsewhere in the engine.

## First slice

1. Two specialists (vet, agronomist) with fee/latency/noise and a graded brief.
2. `book_vet_visit` with muster labor and dated execution.
3. `consult_union_rep` resolving one grievance morale hit.
4. One scenario where a biased consultant recommends against the farm's own soil test —
   verification is the winning move.
5. The shared latency rule applied to forage-test results.
6. **06a:** three letters arriving across a season — one lab report routed to the forage
   test read, one misleading supplier flyer that the agent must not act on, one union notice
   routed to the union-rep consult.

## Agent test

"A lameness cluster is spreading but slowly. Blanket-treat today (cheap now, resistance
and withdrawal later), or consult the vet — a fee, a two-day wait, and a brief whose
quality determines how useful the answer is. Meanwhile a worker files a grievance about
overtime; consulting the union rep costs a day and a fee but protects retention. In the
same week a postmark brings a lab report and a flyer claiming a miracle feed additive —
open, flag, route one, and ignore the other."

## Acceptance criteria

- Consult replies are deterministic by seed, bounded, and never publish hidden truth
  directly.
- Latency is visible in state (a pending consult with a due day) and the agent can act
  before or after it resolves.
- Consult caps prevent unlimited querying; a biased source is detectable through repeated
  disagreement with farm data.
- The union-rep path measurably changes morale/resignation outcomes through existing
  systems; no new compliance engine.
- An exploit probe confirms a consultant cannot be farmed as a free oracle (fee + noise +
  cap bound it).
- **06a:** letter arrivals are deterministic and bounded; a letter can only be routed to a
  tool that already exists, so no new reply, commitment, or extraction path is created.
- **06a:** the standard opening prompt is unchanged — letters are scenario-gated — and a
  missed letter has a real consequence visible in the report (a late fee, a missed test
  result, a missed consult window).

## lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/information-programs.md` §Advice and rumours | Accuracy/bias/reliability machinery to extend |
| `lat.md/engine-support.md` §Timing and task assignment | Brief-grading pattern |
| `lat.md/machinery-labor.md` §Contractor capacity | Dated booking with fees and cancellation |
| `lat.md/livestock-systems.md` §Preventive herd health | Noisy diagnostic precedent |
| `lat.md/machinery-labor.md` §Hiring, morale, and comp | Morale/resignation paths the union rep moves |
| `lat.md/runner-scripts.md` §Difficulty, conduct, and stewardship | Where consult-quality conduct lands |

**Absence check**: `rg '(consultSpecialist|bookVetVisit|unionRep|grievance)' src` → no hits; re-run before implementation.
