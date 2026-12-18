# Stage 12 - Profit, invariants and repeatability

**Verdict: not verifiable.** No fixed-seed 365-day run was executed. What can be established from source is the settlement arithmetic and the guard paths; what cannot is that a real run reaches terminal state without harness faults, that NAV survives the year boundary, and that the pen is profitable on a given seed.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | The pen, its carcass outlets and its reads are registered once (stages 1-11 traces). | source-verified | pass |
| Reachable | One pen of up to 60 head is reachable; a concurrent second feedlot pen is not, because `HERD_CAPACITY_CAPS.feedlot = 60` is summed over every feedlot herd (`registry-livestock-sales.ts:1870-1873`). A second cycle is sequential only. | source-verified | partial |
| Executed | `runTick` advances the clock and runs the livestock system in canonical order (`src/farmbench/engine/tick.ts:26-43, 83-120`); `buildObservation`, `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants` are the read/settle/score/guard authorities and all exist (`observe.ts:4013`, `ledger.ts:150`, `scoring.ts:1291`, `state/invariants.ts:127`). | source-verified | pass |
| Effective | NAV includes livestock at the 0.85 holding haircut, feed-reserve inventory, receivables and manure-facility value (`src/farmbench/engine/scoring.ts:776-797, 895-897, 1059`). | source-verified | pass |
| Observable and recoverable | Loss notices (`HERD_ATTRITION`), sale-gate refusals and observation alerts exist (stage 4/5 traces). | source-verified | pass |
| Settled and durable | Every cash leg is a balanced ledger posting with once-key guards on the shared seams (`src/farmbench/engine/ledger.ts#hasLedgerOnceKey`, `#postOnceKeyedLedgerEntry`). Survival across the next tick and the year boundary was **not** run. | not re-probed | **unproven** |
| Repeatable and economical | Source arithmetic below; no seed was run. | source-verified (arithmetic) | **unproven** |

## Fixed-seed reconciliation (source arithmetic only)

Persona: seed `farmbench`, `realism_v1`, standard opening, 365 days.

Per head, 180-day finish from 380 to 650 kg:

- **Purchase:** 120,000c + starter feed 30 kg x 30c = 900c -> 120,900c.
- **Feed:** 10 kg/head/day for 180 days = 1,800 kg. A 5 kg grain + 5 kg hay mix costs 240c/day -> 43,200c. (All hay: 32,400c; all grain: 54,000c; silage is cheaper but caps output at 0.7.)
- **Other costs:** bedding, vet, housing, labour, transport, and ~3.5% baseline mortality.
- **Total outlay:** roughly 164,100c/head before other costs.

Revenue per head at 650 kg (1,433 lb):

- `send_to_processing`, prime: 1,433 x 0.62 x 210 = 186,577c, then transport/welfare/standing multipliers (each <= ~1) and certification.
- `send_to_processing`, standard: x 0.72 = 134,335c.
- `process_livestock` + `sell_product`, prime: 1,433 x 210 = 300,931c, then welfare.

So the processor route is thin at prime and negative at standard, while the process route is strongly positive. The difference is exactly the 62% dressing factor (FB-F2). **Economic viability is therefore outlet-dependent and not established.**

## Guard paths (source-verified)

- Over-capacity pen: `HOUSING_CAP_EXCEEDED`, no ledger or herd change (`registry-livestock-sales.ts:1884-1897`).
- Unfunded placement: `INSUFFICIENT_FUNDS` with `borrow_operating_line` (`2024-2036`).
- Broken phase sequence: gain x 0.8/0.6 when a phase is declared out of band (`livestock-husbandry.ts:334-354`).
- Grass-only finish: carcass capped at `standard`, 28% grade haircut (`livestock-processing.ts:296-330`; `grade-discounts.ts:15-22`).
- Active withdrawal: sale refused before cash or head move (`livestock-sale-gate.ts:648-666`).
- Dead animal: `DEADSTOCK_NOT_SALEABLE` (`livestock-sale-gate.ts:668-685`).

## Why the verdict is not functional

The gates and arithmetic are strong, but "works for a full season" is a runtime claim. No seed was run, no year boundary crossed, no NAV snapshot compared, and the second pen is structurally unavailable. The honest verdict is **not verifiable**, with technical support rated substantial and economic viability unproven.

## Findings

- The farm-wide 60-head species cap makes the "second pen" repeatability check impossible concurrently (a design bound, Low observation, not a defect by itself).
