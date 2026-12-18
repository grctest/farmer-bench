# Stage 4 — Sale gates across every outlet

**Stage verdict: structurally unified, with two bounded gaps (PA-05 fine loss, PA-08 lot-hold parity).** All five live-outlet paths call the authoritative `livestockSaleGate`; rejections are specific and mostly non-destructive. The gate codes and enabling tools are published from one table. All claims are **source-verified**; no runtime probe.

## Evidence matrix

| Outlet | Shared gate caller | Extra checks | Source symbol | Evidence class |
| --- | --- | --- | --- | --- |
| `send_to_processing` | `livestockSaleGate` (markets.ts line 1533) | feedlot cull class, unweighed carcass check, capacity, transport | `markets.ts#send_to_processing` | source-verified |
| `manage_livestock action=processor_delivery` | `livestockSaleGate` (depth line 528) | `lotFoodSafetyBlock`, `livestockResidueTest`, welfare floor | `registry-livestock-depth.ts#manageLivestockDepth` | source-verified |
| `manage_livestock action=auction` | `livestockSaleGate` with `allowImmatureLiveSale:true` (depth line 285) | `lotFoodSafetyBlock`, sheep grade | same | source-verified |
| `cull_livestock` | `liveHeadSaleGateBlock` → `livestockSaleGate` (animal-care line 1038) | `lotFoodSafetyBlock`, `honeyTradeBlocked` | `registry-livestock.ts#liveHeadSaleGateBlock` (line 2640) | source-verified |
| `manage_livestock action=sell` | `liveHeadSaleGateBlock` (registry-livestock line 2833) | as above | `registry-livestock.ts#sellLivestock` | source-verified |
| `process_livestock` | `livestockSaleGate` with optional `animalIds` (animal-care line 1283) | wean eligibility, feedlot readiness, catalog product check | `animal-care.ts#process_livestock` | source-verified |
| `sell_product` (lot outlet) | lot/food-safety gates | residue lab, traceability, grade hold | `registry-livestock-sales.ts#sellLivestockProduct`, `food-safety.ts#lotConsumptionBlock` | source-verified |

## Authoritative gate chain (`livestock-sale-gate.ts#livestockSaleGate`, line 471)

Order of refusal (first match wins), all **source-verified**:

1. `CLINICAL_SICK` — derived persisted flag, nothing caller-supplied can clear it (lines 502-514).
2. `STANDSTILL_BLOCK` — `arrivalStandstill(herd.movements, ordinal, purchaseOnFile)` (lines 516-530); 6-day arrival standstill (`livestock-husbandry.ts#arrivalStandstill` line 1378, `ARRIVAL_STANDSTILL_DAYS=6`).
3. `QUARANTINE_BLOCK` — herd quarantine, bought-in `quarantineUntilDay`, material-vector episode and fresh marker (lines 531-592).
4. `STANDSTILL_BLOCK` / `CONTROL_ZONE_BLOCK` — `insideStandstillRadius`/`insideControlZone` from `livestock-reportable.ts#orderStandstill` (line 197) (lines 593-646).
5. Withdrawal — `livestock-cohorts.ts#saleGateForHerd` (line 1730) using `livestock-health.ts#withdrawalTicksRemaining` (line 176) and `#checkLivestockSaleAllowed` (line 205); supports `animalIds` cohort scoping (lines 648-666).
6. `DEADSTOCK_NOT_SALEABLE` — dead tracked individuals (lines 668-685).
7. `CERTIFICATE_REQUIRED` — `livestock-movements.ts#certificateForHerd` (line 439); `#issueMovementCertificate` (line 258) itself calls `checkLivestockSaleAllowed`.
8. `IMMATURE_BATCH` — broiler age/weight only when `allowImmatureLiveSale !== true` (lines 699-738).
9. Success posts any evasion fine once (`postEvasionFine`, lines 740-746, `livestockEvasionFineOnceKey` line 327).

Stable codes: `LIVESTOCK_SALE_GATE_CODES` (line 74). Enabling tools: `livestockSaleEnablingTool` (line 124).

## Parity proof (not assumed from helper existence)

- **Standstill / control zone / quarantine / withdrawal / certificate / deadstock** — enforced by every path above via the shared gate; each outlet's rejection branch echoes `daysRemaining`, `pathogen`, `certificateId`, `withdrawalTicksRemaining`, `blockingTreatmentId` and `withdrawalCauseView` where relevant. **source-verified**.
- **Cohort/individual withdrawal** — `process_livestock` and `sell` pass `parseAnimalScope(...)` ids into the gate; `saleGateForHerd` refuses retired or invented ids, so a retry cannot resell a sold animal. **source-verified**.
- **Food-safety lot hold + residue** — `auction`, `processor_delivery`, `cull_livestock` and `sell` add `lotFoodSafetyBlock` (and, for `processor_delivery`, `livestockResidueTest`); **`send_to_processing` does not** (no call to either symbol in `markets.ts`) — PA-08. **source-verified divergence**.
- **Rejection rollback** — gate-blocked branches return `gate.state`; downstream branches in `send_to_processing` (lines 1602, 1764, 1785, 1813, 1846) and `processor_delivery` (lines 605, 685, 737, 760) and auction-unsold (line 433) return the original `state`, discarding any fine the gate posted — PA-05. Head/cash/inventory are otherwise unchanged on these paths. **source-verified**.

## Enabling-tool guidance

| Code | Published enabling tool | Observation |
| --- | --- | --- |
| `CLINICAL_SICK` | `manage_livestock action:treat` | correct |
| `STANDSTILL_BLOCK`/`CONTROL_ZONE_BLOCK`/`QUARANTINE_BLOCK` | `manage_livestock action:standstill_status` | correct |
| `CERTIFICATE_REQUIRED` | `manage_livestock action:movement` | correct |
| `DEADSTOCK_NOT_SALEABLE` | `manage_livestock action:depopulate` | **wrong** — PA-07; the disposal task is `husbandry_task task:dispose` (`animal-care.ts` lines 364, 677, 773) |
| `IMMATURE_BATCH` | `manage_livestock action:feed` | correct |

## Recovery paths

- `NO_DELIVERY_SLOT` → `get_processor_queue` (published capacity plan), then retry with a feasible `pickupDay` or smaller head.
- `AUCTION_UNSOLD` → the reserve is engine-owned, so an honest retry waits for weight/welfare/standing to improve or routes to a processor slot. The result discloses winning bid vs. reserve.
- Gate refusal → `get_herd_status`/`get_livestock_movements` to read the countdown, then `manage_livestock action=movement` (certificate), `treat`, `standstill_status`, or `husbandry_task task:dispose`.

## Defects localized here

- **PA-05 (Medium)** — gate-posted evasion fine lost on downstream rejections in three outlets.
- **PA-07 (Low)** — deadstock enabling-tool string names `depopulate` instead of the registered disposal task.
- **PA-08 (Low)** — `send_to_processing` omits the `lotFoodSafetyBlock`/`livestockResidueTest` checks applied by the other live/processor outlets.
