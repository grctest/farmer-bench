# Stage 1 - Orientation

Planned season: seed `1`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days /
1,460 ticks. No run was executed (source-only audit), so this stage is a source trace, not a session
transcript.

## Stage verdict

**Partially functional.** The three orientation tools are registered once, provider-visible and
read-only in every phase, and they disclose herd withdrawal clocks, lot holds and honey state from
persisted state without previewing a seeded buyer-test outcome. The per-lot sale-block projection is
incomplete: it can never report the withdrawal block that the sale gate enforces.

## Evidence matrix

| Gate | Public tool / action | Registration and availability | Handler and engine read | Persisted state | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `get_food_safety_status` | `w3ReadToolEntries` (order 2.0) spread into `observabilityToolEntries`; domain `observe`, phase `*`, `readOnly: true`, no availability predicate, no placeholder | `foodSafetyStatusTool` | none | returns the readout itself | none | `src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool` | source-verified | Pass |
| Exposed | `get_herd_status` | `foundationToolEntries` order 137; phase `*`; provider schema declares `herd_id`, `detail`, `cursor`, `limit` | `herdStatus` | none | herd withdrawal alert, care, reserves, standstill | none | `src/farmbench/tools/registry/foundation.ts#herdStatus` | source-verified | Pass |
| Exposed | `get_observation` | `observeToolEntries` order 0; phase `*`, read-only | `buildObservation` | none | quality slice, apiary hold countdown, zone withdrawal alerts | none | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Pass |
| Reachable | all three | no phase lock, no domain prerequisite, no capacity/cash/inventory gate; an empty herd list returns `herds: []` rather than an error | - | - | - | - | as above | source-verified | Pass |
| Executed | `get_food_safety_status` | dispatcher validates the generated schema, normalizes aliases, invokes the handler | `foodSafetyStatusTool.invoke` | - | - | - | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified | Pass |
| Effective | herd withdrawal countdown | reads `checkLivestockSaleAllowed` over persisted `herd.treatments` | - | `treatments[]` | published per herd | none | `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` | source-verified | Pass |
| Effective | lot hold / traceability | reads `lotHoldActive`, `traceabilityComplete`, `traceabilityLotId` | - | `lotHoldUntilTick`, `origin`/`seedLotId`/`processedFromLotId` | published per lot | none | `src/farmbench/engine/food-safety.ts#traceabilityComplete` | source-verified | Pass |
| Effective | lot `saleBlock` | `finishedGoodSaleBlock({ withdrawalActive: matchingWithdrawalActive(...) })` with **no source herd ids** | - | - | published per lot | none | `src/farmbench/tools/registry/w3-read-tools.ts` lines 455-475 | source-verified | **Fail** |
| Observable | no seeded outcome preview | `residueTestOutcome` is not called anywhere in the status handler; the description states "no seeded residue outcome is previewed" | - | - | basis string | - | `w3-read-tools.ts#foodSafetyStatusTool` | source-verified | Pass (L-37-4 holds) |
| Recoverable | enabling tool on a block | `lotGradeHoldQuarantineBlock` names `dispose_contaminated_eggs` / `get_food_safety_status` / `sample_lot`; herd alert names `get_observation` | - | - | - | - | `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` | source-verified | Partial |

## What an agent can see at orientation

- **Herd withdrawal**: per herd, `active`, `ticksRemaining`, `blockingTreatmentId` and every
  treatment with its own remaining ticks (`get_food_safety_status`), plus a mirrored
  `WITHDRAWAL_ACTIVE` alert in `get_herd_status`.
- **Lot holds and lineage**: for every residue-tested lot, `traceable`, `traceabilityLotId`,
  `holdActive`, `holdUntilTick` and a `saleBlock`.
- **Honey**: whether the apiary sale is blocked (withdrawal clock or residue violation) and the
  colony count; `get_observation` adds a per-colony hold countdown whose enabling tool resolves
  through the legacy alias `get_apiary_status` to the registered `get_apiary_quality`.
- **No seeded outcome**: the buyer-test draw is not previewed, so the status cannot be used as an
  oracle for tomorrow's rejection.

## Defects found in this stage

### FS-37-06 - lot `saleBlock` cannot report a withdrawal

`get_food_safety_status` builds each lot row as:

- `saleBlock: finishedGoodSaleBlock({ productId, withdrawalActive: matchingWithdrawalActive(state.livestock, productId, ticks), traceable })`.

Two source facts make that field structurally incomplete:

1. `finishedGoodSaleBlock` returns `null` for every product that does not start with `processed_`
   (`src/farmbench/engine/food-safety.ts` lines 464-474), so raw egg, milk and meat lots always show
   `saleBlock: null` even while the herd withdrawal blocks their sale.
2. For `processed_*` products, `matchingResidueHerds` returns `[]` when `sourceHerdIds` is empty
   (lines 79-83), and the status tool never supplies source herd ids. `matchingWithdrawalActive`
   therefore returns `false`, and a finished good can only ever show `TRACEABILITY_INCOMPLETE`,
   never `WITHDRAWAL_ACTIVE`.

The sale gate itself (`finishedGoodSaleGate`) additionally checks the batch's inherited withdrawal
tick, which the status tool does not read at all. An agent that orients with this tool can believe a
lot is clean while `sell_product` refuses it.

Severity: Medium. Fix and regression scenarios: FS-37-06 in
[findings-and-fixes.md](findings-and-fixes.md). Related: H-37-1.

## Runtime status

Not re-probed. Registration, schema generation and handler wiring are source-verified; actual
envelopes, paging and phase behavior were not exercised.
