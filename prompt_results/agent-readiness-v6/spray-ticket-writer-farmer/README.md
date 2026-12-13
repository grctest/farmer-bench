# Spray-ticket writer farmer - agent-readiness audit

Entity: `prompts/scenario-prompts/85-spray-ticket-writer-farmer.md`.
Source audited: current `/workspace/farmer-bench/src/farmbench` on 2026-12-13.
No dispatcher probe was authorized; runtime behavior is **not re-probed**.
Every claim below is **source-verified** unless labelled otherwise.

## Verdict

**Overall: Partially functional.**

- **Technical support: partially functional.** The spray ticket is extracted,
  validated, persisted on the work order, priced at completion, and a
  worked-through stop breach now feeds the inspection lottery. But ticket
  completeness gates booking only when the caller opts into
  `ticketPolicy: strict`, and instruction wording never reaches spray drift
  pricing.
- **Economic result: not established.** Source alone cannot show that a
  fixed-seed 365-day season profits from ticket precision; no run was made.
  Generic reference profitability would not establish this persona either.

## Fixed setup

Seed 42, standard ruleset, standard opening scenario, 365-day horizon -
recorded for every evidence item; runtime not re-probed.

## Documents

| File | Stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | 1. Orientation |
| [02-ticket-writing.md](02-ticket-writing.md) | 2. Ticket writing |
| [03-instruction-quality.md](03-instruction-quality.md) | 3. Instruction quality |
| [04-drift-terms.md](04-drift-terms.md) | 4. Drift terms |
| [05-stop-breaches.md](05-stop-breaches.md) | 5. Stop breaches |
| [06-execution.md](06-execution.md) | 6. Execution |
| [07-profit.md](07-profit.md) | 7. Profit |
| [findings-and-fixes.md](findings-and-fixes.md) | all |
| [verification.md](verification.md) | method and limits |

## Headline findings

- **High SP-01** (prior T-01, still open) - blank and vague tickets book and
  run exactly like complete ones unless the caller passes
  `ticketPolicy: strict`; both the booking gate
  (`registry-work-orders.ts:1920-1949`) and the in-flight stop pause
  (`scheduler/index.ts:643-663`) are keyed to that caller-selected flag.
- **Medium SP-02** (prior T-02, still present) - the live drift multiplier
  call at completion omits `instructionText`
  (`crop-operations.ts:1215-1218`), so written wording can never earn the
  "specific" tier; `applySprayTicketDriftTerm` has no caller.
- **Medium SP-03** - the ticket stop cutoff is caller-declared and unbounded
  (`spray-ticket-terms.ts:436-477`); an agent can set a cutoff that can never
  be breached, and no label wind/rainfast authority is cross-checked.
- **Medium SP-04** - a caller `bufferM` replaces the label buffer in drift
  geometry (`crop-interventions.ts:356-364`) with no upper bound, so a huge
  ticket buffer suppresses all neighbour drift deposition
  (`weather.ts:1641`) while label legality still uses the label buffer.
- **Low SP-05** - `readBack.day` and `readBack.operatorId` are persisted but
  never validated against the spray day or the bound operator.
- **Low SP-06** - `mapRef` and `rateCardId` are persisted but consumed only
  by completeness scoring.
- **Low SP-07** - `sprayTicketReworkHours` has no caller.

Positive: a worked-through breach posts a 2 h x 1,500 c rebook debit, records
a `spray_drift` violation, routes drift complaints with the ticket multiplier,
and its `SPRAY_STOP_BREACH` notice is turned into a `spray_stop_breach`
inspection-lottery violation by `recordSprayStopBreachViolations`.
