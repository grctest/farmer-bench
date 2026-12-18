# Stage 12 - Unsellable and failed output (`corn_early`)

Fixed scenario: seed `1` (declared, not executed), ruleset `realism_v1`, canonical `standard` opening, 365-day horizon. No runtime probe: runtime-probed = none; runtime behaviour not re-probed.

## Evidence matrix

| Gate | Result | Evidence | Evidence class |
|---|---|---|---|
| Contract fallback defined | pass (n/a to corn) | `CONTRACT_DISCOUNTED_CROPS` does not include corn/corn_early (`timing-curves.ts:1042-1067`), so `contractSettlementMode` is always `contract` and `CONTRACT_FALLBACK_FACTOR = 0.8` (`:1111`) applies only to other crops. Corn has a deep spot market, so no fallback is needed |
| Severe-moisture rejection | pass | `assertLotSaleable` -> `ELEVATOR_REJECTED` with `enablingTool: manage_storage`, `action: dry_batch`, `targetMoisturePct` (`elevator.ts:446-504`); lot is left untouched; drying path exists |
| Mycotoxin suspicion -> sample grade | pass | `effectiveGradeForLot`, `settlementGradeCapForLot`; sample still prices through `GRADE_DISCOUNTS.sample` at every outlet |
| `grainGradeAfterStorageDays` | pass | Night aging (`market-system.ts:215-250, 750`) |
| Failed `ip_corn` contract | pass | `contaminationDowngrade` appends `_downgraded`; price falls through `DEFAULT_GRADE_DISCOUNT` 5% and the 40 c failed-lot discount inside the specialty band (`specialty-contracts.ts`, `lat.md/marketing-channels.md`) |
| Residue-test / traceability holds | pass | `food-safety.ts#residueTestOutcome` is state-derived and replay-stable; sale paths check holds before cash |
| `assertStateInvariants` prevents double sale / corrupt lot | pass | lot quantity and value swept; elevator settlement ticket replay guard (`elevatorSettlementTicketId`); `consumeInventoryQuantity` throws on over-draw (`storage-logistics.ts:873-893`) |
| Rejected lot cannot become cash | pass | refusal returns zero payable with `disposal` (`market-sale-paths.ts:576-623, 242-247`); unsellable crop pays zero even with a booked lot value |
| Disposal path defined | pass | `refusedLotDisposal` posts the standard disposal cost; value-added expired lots have `dispose_expired_finished_good` |
| Non-RMA status gap | **fail** | `corn_early` has an RMA profile (CE-03), so the documented "non-RMA" failed-crop story (no insurance/fallback) does not match the code; the code actually gives it prevented-planting coverage |

## End-to-end trace

| Step | Authoritative symbol | Detail | Evidence class |
|---|---|---|---|
| Tool/schema | `sell_spot`, `settle_elevator`, `sell_direct`, `settle_specialty_contract`, `manage_storage` | refusals return coded envelopes | source-verified |
| Availability predicate | `M/A/E` | standard | source-verified |
| Handler | sale/storage handlers | check gate before pricing | source-verified |
| Engine mutation | `sellSpotLot`, `consumeInventoryQuantity`, `postLedgerEntry` | only after gates | source-verified |
| Scheduler/Night | storage aging, contract collections, insurance settlement | Night-only | source-verified |
| Persisted state/invariants | refusal reason on lot, elevator settlements, lien markers, policy claim fields (`invariants-insurance.ts`) | fail closed |
| Observation | saleable-lot quality with refusal reason; `get_insurance_status` | bounded |
| Ledger/NAV | zero-payable refusal or discounted sample sale; disposal cost; policy indemnity | balanced |
| Repeat path | retry after drying/cleanout | no mint on retry |

## Findings

- **CE-03 (Medium)** - insurance authority contradicts the non-RMA statement.
- No Critical fallback gap: a rejected corn_early lot stays owned, can be dried, sold at sample grade, or disposed of at a posted cost.

## Verdict

**Fully functional** (technical support) for the fallback chain; CE-03 is the open documentation/authority conflict.
