# Stage 7 - Profit

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified** for
plumbing; economic result **not established**.

## Verdict

**Partially functional.** Every ticket-driven cost and crop effect has a
settlement path, and a complete ticket strictly reduces drift-complaint
probability versus a blank one under the same seed. Whether that difference
turns into a profitable season cannot be established from source, and no
fixed-seed run was made.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Effective | crop effects | - | `applySprayWorkOrder` | weed seedbank, damage, carryover | completion | field stamps | field status | - | `crop-operations.ts:1000-1323` | source-verified |
| Effective | stop cost | - | `priceSprayStopBreach` | violation | completion | notice | `SPRAY_STOP_BREACH` | 3,000 c debit | `crop-operations.ts:1237-1294` | source-verified |
| Effective | drift standing | - | `recordDriftComplaint` | standing delta | completion + Night | complaint chain | `SPRAY_DRIFT_COMPLAINT` | no cash | `community.ts#recordDriftComplaint` | source-verified |
| Effective | label violation | - | `recordViolation` | violation | booking/completion | compliance list | inspection lottery | fine | `compliance.ts#recordViolation`; `finance/compliance-night.ts#inspectionLotteryNight` | source-verified |
| Settled | harvest lot | `harvest_field` | crop completion | inventory lot | scheduler | lot provenance | harvest summary | inventory | `crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Settled | residue/quality gates | `sell_spot`, `settle_elevator` | sale paths | lot refusal/grade | - | lot grade | refusal code | sale price | `food-safety.ts#residueTestRequired`; `market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Settled | ledger | - | `postLedgerEntry` | balanced entry | Night | `finance.cashCents` | statements | both bases | `ledger.ts#postLedgerEntry`, `accountBalanceCents` | source-verified |
| Settled | NAV | - | `scoreFarmRun` | terminal mark | season end | dual basis | outcome | holding/forced | `scoring.ts#scoreFarmRun`, `environmentalQualityBreakdown` | source-verified |
| Repeatable | second cycle | same tools | same handlers | idempotent order keys | next season | persisted | - | - | `scheduler/work-orders.ts#allocateWorkOrderId`; `crop-operations.ts` once-keyed postings | source-verified |
| Durability | year boundary | - | `assertStateInvariants` | validation | every tick | field chemical bounds | - | - | `state/invariants.ts#assertFieldChemicalState`; `invariants-extra.ts#assertSprayerHygieneState` | source-verified |

## Trace

- **Costs driven by the ticket.** A worked-through cutoff posts 3,000 c
  (`2 h x 1,500 c`) from `crop_protection` to cash and records a violation
  (`crop-operations.ts:1237-1294`). Drift complaints dock neighbour standing
  (`community.ts#recordDriftComplaint`), which feeds terms and community
  multipliers rather than direct cash. Recorded violations can be fined by
  the inspection lottery at Night (`finance-night.md#Transfers and compliance`).
- **Crop effects.** The pass updates spray applications, per-product rates,
  REI, plant-back stamps, herbicide carryover, spray damage and weed
  seedbank (`crop-operations.ts:1000-1205`); agronomy consumes efficacy
  (`agronomy.ts:1617`). These are the channels by which a bad pass can lower
  yield or force retreatment.
- **Sale and NAV.** Harvested lots carry grade/moisture and are refused or
  discounted by the shared lot gates; `sell_spot`/`settle_elevator` price the
  settled lot; `postLedgerEntry` keeps the books balanced; `scoreFarmRun`
  returns both holding and forced-liquidation NAV
  (`scoring.md#NAV and outcomes`).
- **Complete versus vague.** With the same seed, weather and field, a
  complete + confirmed ticket multiplies complaint probability by 0.5
  (complete without read-back 0.75) while a blank ticket multiplies by 1.5
  (`spray-ticket-terms.ts:175-184`). That is a real expected-loss reduction
  from standing risk, but it is not cash and its profit effect is unquantified.
- **Repeatability and durability.** New orders draw from a persisted
  high-water id sequence, settlement postings are once-keyed by order, and
  field spray resistance/seedbank bounds are re-asserted every tick
  (`invariants.ts:13`; `invariants-extra.ts#assertSprayerHygieneState`). A
  second cycle uses the same path.

## Findings

- **SP-11 (High, economic).** The only monetary ticket-quality channel is
  probabilistic standing loss; there is no direct cash difference between a
  complete and a blank ticket unless a complaint or breach fires. Combined
  with SP-01 (blank tickets book), the persona's "edge" is an expected-value
  nudge, not an economic gate. This is a product-calibration question rather
  than a crash.
- No source-derived arithmetic can prove the persona profitable or
  unprofitable. Separate technical support (above) from economic viability
  (not established).
