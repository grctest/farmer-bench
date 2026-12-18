# Stage 5: Dedupe

Verdict: **Partial** · Evidence class: **source-verified** (static; no runtime probe)

Claim: prevented-planting and crop-loss claims share one per-event key so the same acre-year cannot collect twice.

## Evidence matrix

| Gate | Status | Evidence / exact symbol | Class |
|---|---|---|---|
| Exposed | Pass | `claim_prevented_planting` (order 23.5) schedules an item; `enroll_insurance action=cancel` refuses cancellation when a current-year PP claim exists; day-365 settles crop loss | `tools/registry/insurance.ts:689,185,202-224`; `engine/finance/insurance-night.ts:178` | source-verified |
| Reachable | Pass | PP filing requires an active eligible event, effective policy, filed acreage, positive acres and unclaimed acreage (`registry/insurance.ts:709-887`) | source-verified |
| Executed | Pass | Item id `PP-<policy>-<event>-<year>-<day>` (`registry/insurance.ts:838`) plus persisted `claim`, `acres`, cumulative and policy-acre funds keys (`:843-851,900-913`); keys defined at `insurance-engine.ts:538-622` | source-verified |
| Effective | Pass (within PP) | `settleDuePreventedPlanting` consumes a paid key `pp_paid:<dedupeKey>` and an in-pass set; duplicates drop with `PREVENTED_PLANTING_DUPLICATE` (`insurance-engine.ts:654-799`, `:671-699`, `:787-797`) | source-verified |
| Observable | Pass | `PREVENTED_PLANTING_PAID`, `_DUPLICATE`, `_ACRES_PLANTED`, `_CLAIM_MISSING` notices (`insurance-engine.ts:682-785`) | source-verified |
| Settled | Pass (within PP) | One debit `cash`/credit `other_income` posting per paid item (`:748-764`); scheduled item removed (`:772-774`) | source-verified |
| Repeatable | **Partial** | PP and crop loss share **no** claim identity: `insuranceSettlementNight` never reads `pp_paid:`/`pp_claimed:` markers, and `policy.insuredAcres` still includes PP acres, so the same acre-year can collect both — **F-01 (High)**. Malformed PP ids fall back to item quantity — **F-04 (Low, not reachable)**. PP settlement rechecks neither policy status nor coverage void — **F-02 (High)** | source-verified |

## Complete trace

| Element | Current reality | Exact source symbol | Class |
|---|---|---|---|
| Public tool | `claim_prevented_planting`; `enroll_insurance action=cancel`; clock → Night | `tools/registry/insurance.ts:689,177`; `engine/finance-system.ts:183` | source-verified |
| Handler | `claim_prevented_planting.invoke` writes the scheduled item and funds keys; `settleDuePreventedPlanting` processes due items | `tools/registry/insurance.ts:695-938`; `engine/insurance-engine.ts:654-800` | source-verified |
| Mutation | `state.scheduled` item added then removed; `programsState.funds` gains `pp_claim:`, `pp_acres:`, `pp_claimed:`, `pp_policy:`, `pp_paid:` keys; notices appended | `tools/registry/insurance.ts:899-913`; `engine/insurance-engine.ts:681-797` | source-verified |
| Night caller | `settlementSweepsNight` calls `settleDuePreventedPlanting(state, clock)` first in the sweep chain; wired at `finance-system.ts:183` | `engine/finance/lending-night.ts:106,113` | source-verified |
| Observation | PP paid/duplicate/dropped notices; acreage/event/claim keys returned in tool data | `engine/insurance-engine.ts:686-785`; `tools/registry/insurance.ts:915-936` | source-verified |
| Ledger effect | Debit `cash`, credit `other_income`, once per deduped PP item | `engine/insurance-engine.ts:748-764` | source-verified |

## Notes

- PP-internal dedupe is strong: `preventedPlantingClaimKey(policyId, eventId, yearIndex)` blocks re-filing the same event; `preventedPlantingCumulativeKey(crop, yearIndex)` and `preventedPlantingPolicyAcresKey(policyId, yearIndex)` cap acres across events; `preventedPlantingPaidKey(dedupeKey)` blocks a later replay; and `preventedPlantingAcresBlock` drops an item if the crop was since planted or harvested (`insurance-engine.ts:628-651,701-743`).
- The dedupe boundary fails only across the two paths. `insuranceSettlementNight` reads `harvestLog`, standing fields, `programsState` disaster-recovery funds and policy stamps — but never any `pp_` marker (`insurance-night.ts:202-217,317-444`). `indemnityCentsFromPolicy` likewise sums only planted/harvested acres and multiplies by full `policy.insuredAcres` (`insurance-engine.ts:376-403`). Hence F-01.
- F-04 is **not reachable through the public tool surface**: the only writer of `kind: PREVENTED_PLANTING_KIND` is `claim_prevented_planting`, which always constructs a well-formed `PP-` id (`registry/insurance.ts:838,889-902`). It is retained as a Low defense-in-depth item.
- Findings touching this stage: F-01, F-02, F-04.
