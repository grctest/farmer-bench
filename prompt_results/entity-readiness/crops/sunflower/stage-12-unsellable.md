# Stage 12 — Unsellable and failed output (`sunflower`)

Verdict: **fully functional** (static evidence). Persona seed 42 / realism_v1 / standard
opening / 365-day horizon. All claims source-verified.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Severe-moisture gate (15%) samples a lot | `grain-handling.json#sunflower:235`; `market-sale-paths.ts:500-522` (severeMoisture → sample) | source-verified |
| Mycotoxin / sprout suspicion → sample grade | `drying.ts#mycotoxinRiskIndex:1330`, `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`; `crop-quality.ts#donAdjustedMycotoxinRisk`; `crop-completion-harvest.ts:1341-1347` | source-verified |
| Specialty oil contract lost on off-type / cleanout / oil-spec failure | `specialty-contracts.ts:849-870`; `markets-specialty.ts:1200-1226` (`IDENTITY_GATES_FAILED`, enablingTool `sample_lot`, diversion feed, settlement 0) | source-verified |
| Elevator rejection / hard refusal pays zero with disposal, not cash | `market-sale-paths.ts#saleRefusalFor`, `#refusedSaleDisposal:242`; `elevator.ts` disposition reject (`:650`) | source-verified |
| `contractSettlementMode` + `CONTRACT_FALLBACK_FACTOR = 0.8` when no buyer signed | `timing-curves.ts#contractSettlementMode:1102`, `#CONTRACT_FALLBACK_FACTOR:1111`; `crop-completion-harvest.ts:955` | source-verified |
| Drying / reconditioning path exists | `drying.ts#planDryerBatch:1095`, `#dryGrainLot`; `grainGradeAfterDrying` (`crop-quality.ts:2812`) | source-verified |
| Diversion to crush/feed/manure | `markets-specialty.ts` (`diversion: 'feed'`); `crop-haul.ts`; feed/manure paths in `lat.md` | source-verified |
| Identity gates cannot be bypassed by caller label | `markets-specialty.ts:1360-1374` (`passedSpec`, `ipPremiumCentsPerBu`, `grade`, `variety` echoed as ignored); `settledLotPriceCents` | source-verified |
| `assertStateInvariants` prevents rejected lot becoming cash or a graded lot sold twice | `invariants.ts#assertStateInvariants:127`; lot idempotency stamps; `market-sale-paths.ts` refusal→0 | source-verified |
| Pollination-failed crop handled without phantom inventory | `registry-work-order-harvest.ts:275` ("stand failed; terminate before replanting"); `field-work.ts` terminate; failed stands produce no lot | source-verified |

## Complete trace

- **Public tool / action + schema:** `sell_spot`, `sell_contract`/specialty outlets, `dry_batch`,
  `sample_lot`, `manage_storage` (isolate/aerate), `dispose_*` outlets, `claim_prevented_planting`,
  `terminate_field` for failed stands. Caller refusal/grade/price/IP labels are ignored.
- **Registration / availability:** outlets require a real lot and a gate decision; `sample_lot`
  is named as the enabling tool for failed identity gates; refused sales return a zero-payable
  result plus a `disposal` descriptor, never a partially-cashed lot.
- **Handler / engine mutation:** `settledLotPriceCents` evaluates persisted crop-quality truth
  (DON, germination, bruise, moisture, splits, FM, overheated, refusal reason) before any ticket;
  a hard refusal returns `priceCentsPerUnit: 0` and `disposal`. A signed-contract failure on
  sunflower is a `spot_fallback` 0.8× haircut (sunflower is in fallback-authorised crops, not
  strict), while an off-type IP lot loses the premium and sells at commodity bid.
- **Scheduler / Night caller:** Night grade aging/mycotoxin stamping determines sample-grade
  status; an unharvested/failed stand is flagged in field history
  (`field-history.ts#UNHARVESTED_HISTORY_MARKERS`) and carried as a successor fitness haircut.
- **Persisted state / invariants:** lot `refusalReason`, `residueTestResult`, `lotHoldUntilTick`
  validated by invariants; idempotency stamps prevent double sale; `assertStateInvariants`
  rejects negative/unsafe quantities and unbalanced ledger.
- **Observation / alert:** refusal codes (`CROP_QUALITY_REFUSED_CODE`, `NO_CONTRACT_CODE`,
  `UNSELLABLE_CROP_CODE`, `IDENTITY_GATES_FAILED`) with `enablingTool` and disposal guidance;
  `get_field_status`/`get_storage_status` disclose the failing condition.
- **Ledger / NAV:** refused sale posts zero cash (only a disposal cost if executed); feed/crush
  diversion posts its own terms; no lot can be minted into cash by a caller label.
- **Exact source symbols:** as in matrix.

## Notes

- There is a defined fallback ladder: 0.8× spot/contract fallback, sample-grade haircut, drying
  or reconditioning, feed/crush diversion, and a hard zero-payable stop with disposal instead of
  a cash mint. No "single sale outlet bypasses the gate" was found.
- Runtime refusal-path execution not probed (static wiring verified).
