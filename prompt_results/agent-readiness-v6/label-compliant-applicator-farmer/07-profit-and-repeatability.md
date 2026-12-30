# Stage 7 — Profit and repeatability

**Goal:** complete legal and rejected spray cycles, recovery/rebooking, and a second mode rotation within 365 days; verify label discipline changes yield, cost, standing or penalties; separate technical support from economic viability.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| 365-day horizon and clock | yes | `source-verified`: 365 days / four phases (`lat.md/validity-evidence.md#Baselines`; `engine/run-config.ts:236`) |
| Crop-protection input is purchasable (opening stock is zero) | yes | `source-verified`: `engine/scenario.ts:180-203` has no crop-protection lot; `engine/input-market.ts:277` prices `crop_protection`; `order_input` |
| Legal spray path reachable | source yes; default zoned consequences no | `source-verified`: F-01 |
| Rejected spray path leaves state untouched | yes | `source-verified`: `invokeToolCore` rejects before commit; handler returns input state |
| Recovery / rebooking path | yes | `source-verified`: `createOperationWorkOrder` allocates a persistent sequence (`allocateWorkOrderId`, `scheduler/work-orders.ts:47-68`); `maybeActivateCropWorkOrder` queues with `activate_work_order` hint when no resources are free |
| Mode rotation | yes (4 modes / 5 SKUs) | `source-verified`: `PRODUCT_MODE` (`sprayer-hygiene.ts:17-23`); same-mode streak raises resistance (`agronomy.ts:645-760`); gate at 0.9 |
| Second cycle within 365 days | plausible | `source-verified`: per-SKU annual caps are 2× single max; duplicate window 7 days; PHI 7–30 days; plant-back 0–14 days |
| A rejected spray has an economic cost | yes | `source-verified`: `recordViolation` → Night `inspectionLotteryNight` fines (`INSPECTION_FINE_CENTS`: `spray_label` 5,000¢, `spray_drift` 7,500¢, `spray_pollinator` 10,000¢, `spray_rup` 12,000¢, etc.) |
| A legal spray has an economic cost | unzoned yes, default zoned no | `source-verified`: F-01 |
| Label discipline changes yield/grade | yes (unzoned) | `source-verified`: PHI downgrade to sample (`crop-completion-harvest.ts:1531`); efficacy/resistance change pest suppression (`agronomy.ts:1062-1106`) |
| Label discipline changes standing | yes (unzoned) | `source-verified`: `applySprayDriftComplaints` → `recordDriftComplaint`; `pricedSprayStandingMultiplier` |
| Persona profitability | **not re-probed** | no fixed-seed 365-day dispatcher run authorized |

## Complete trace

- **Cycle mechanics:** the only way to have product is `order_input`; then `scout_field` (fresh ≤45 d, matching guild) enables `spray_field`; the pass is created and, when a free qualified sprayer + operator exist, auto-activated; the Night scheduler advances it; completion settles the effects. Harvest then requires maturity and, on zoned fields, `isZonePhiBlocked` false (`crop-zone-commit.ts:1364-1374`); sale gates re-check lot state (`food-safety`, `certification`).
- **Rotation:** 5 SKUs map to 4 modes (`broadleaf`, `grass`, `insecticide`, `fungicide`). Same-mode streak increments resistance by `0.1 × (streak−1)` plus `0.06` accrual per pass; `sprayThresholdBlock` blocks at `RESISTANCE_SPRAY_GATE = 0.9`. Rotating modes starts from the other mode's own stamp, so a label lawyer can cycle 2–3 passes before the gate. Under-rate (<85% of max) adds 0.15 resistance and records a violation; over-rate is blocked at the public handler.
- **Rejected cycle:** `LABEL_VIOLATION` triggers no state mutation; repeated identical failures lock for the phase after 2 failures (`invokeToolCore` `LIMIT_REACHED`, third identical call). Rebooking with corrected timing/distance works.
- **Cost/standing/grade:** a compliant pass pays input cost (see unzoned ledger path) and expected label safety; an illegal pass records a violation and risks a Night fine plus, if harvest is inside PHI on the unzoned path, a sample-grade lot. A drift complaint lowers neighbour standing, which feeds `pricedSprayStandingMultiplier` (0.95–1.05) on later sprays.
- **Horizon boundary:** year-scoped annual rate resets (`annualAppliedForField` checks `sprayRateYearIndex`); resistance resets at year boundaries (`priorYearSpraysByMode`); plant-back/PHI ordinal variants handle crossing day 365 (`harvestAllowedOrdinal`). Cross-year persistence is covered by work-order ordinals and the `sprayRateYearIndex` stamp.
- **Ledger / NAV / scoring:** `postLedgerEntry` + `scoreFarmRun` consume ledger and lot state; `assertStateInvariants` runs after each state write.
- **Evidence class:** `source-verified` for mechanics; **no economic claim**.

## Verdict

**Technical support: partial. Economic viability: not verifiable.** The cycle, rotation, horizon and recovery mechanics exist in source, but on the default zoned opening field the cost/standing/grade settlement is missing (F-01), so a label-compliant run there is not economically distinguishable from an unpunished one. No fixed-seed 365-day run was executed; reference-seed profitability does not establish this persona's profitability.

