# Stage 5 — Dedupe

## Scope

Prevented-planting and crop-loss claims must share one per-event identity so the same acre-year cannot collect twice. Re-verify the two open caveats: F1 (no shared claim identity; PP acres stay in the indemnity base and fraud test) and F2 (PP settlement does not re-check coverage void or policy status).

## Evidence matrix

| Gate | Public tool / handler | Mutation | Night caller | Observation | Ledger effect | Source symbol (current tree) | Class |
|---|---|---|---|---|---|---|---|
| Exposed | `claim_prevented_planting` order 23.5 phase `M/A/E` (`src/farmbench/tools/registry/insurance.ts:840`); `report_crop_loss` order 23.2 (`:555`) | — | — | `get_insurance_status` shows claim fields and `settledYear` | — | `insuranceToolEntries` | source-verified |
| PP identity | `claim_prevented_planting` derives `itemId` = `PP-<policy>-<event>-<year>-<day>`, `dedupeKey` = `preventedPlantingDedupeKey(itemId)`, `claimKey` = `preventedPlantingClaimKey(policy,event,year)` | writes `pp_claim:<policy>:<event>:<year>`, `pp_acres:<dedupeKey>`, `pp_claimed:<crop>:<year>`, `pp_policy:<policy>:<year>`, `disaster_recovery:<event>:farm:<year>`, and the `scheduled` item; duplicate returns `ALREADY_FILED` | — | `PREVENTED_PLANTING_DUPLICATE` on replay | none at filing | `preventedPlantingDedupeKey` (`src/farmbench/engine/insurance-engine.ts:547`), `preventedPlantingClaimKey` (`:583`), `preventedPlantingPaidKey` (`:569`), `preventedPlantingCumulativeKey` (`:606`), `preventedPlantingPolicyAcresKey` (`:642`) | source-verified |
| PP settlement | no tool; Night sweep | `settleDuePreventedPlanting` re-checks paid marker, acres block, persisted acre marker, farm acre cap; recomputes amount from the policy guarantee | `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:160`) runs after `insuranceSettlementNight` (`finance-system.ts:162` then `:181`) | `PREVENTED_PLANTING_PAID` / `..._DUPLICATE` / `..._CLAIM_MISSING` / `..._ACRES_PLANTED` / `..._ACRES_OVER_FARM` | debit `cash`, credit `other_income`, once-key `INSURANCE-PP:<item.id>`; stamps `pp_paid:<key>` | `settleDuePreventedPlanting` (`src/farmbench/engine/insurance-engine.ts:682`, post at `:805`) | source-verified |
| Crop-loss identity | `report_crop_loss` is one per policy per year (`claimYearIndex === yearIndex` → `ALREADY_FILED`); settlement is one per crop-year (`settledCropYears`) | — | `insuranceSettlementNight` | `INSURANCE_CROP_YEAR_ONCE` | — | `report_crop_loss`, `insuranceSettlementNight` | source-verified |
| Cross-path identity | No shared claim key joins PP and crop loss. The only link is the shared disaster-recovery cap (`disasterRecoveryRoomCents`, `insurance-night.ts:140`) which applies only when a disaster event is active on the crop-loss day and a PP/deadline record exists for that event | PP filing posts into `disaster_recovery:<event>:farm:<year>`; settlement reads it | `insuranceSettlementNight` | `INSURANCE_CLAIM_BLOCKED` "shared disaster recovery cap exhausted" | capped payout | `disasterRecoveryKey`, `disasterRecoveryCapCents`, `disasterRecoveryRoomCents` | source-verified |
| Encumbrance gate | `plant_field` (`registry/field-work.ts` → `createPlantingWorkOrder`) and `harvest_field` (`createZonedHarvestWorkOrder`/non-zoned path) | `preventedPlantingEncumbranceAcresForCrop` is called only on the **non-zoned** planting path (`registry-work-order-planting.ts:737`) and **after** the zoned-harvest dispatch (`registry-work-order-harvest.ts:201-221`) | — | `PRECONDITION_FAILED` on non-zoned path only | — | `preventedPlantingEncumbranceAcresForCrop` (`:621`), `preventedPlantingAcresBlock` (`:656`) | source-verified |
| Coverage-void re-check | none | `settleDuePreventedPlanting` never calls `coverageVoidForFilings`, `cropPolicyCoversDay`, or checks `policy.status`/`settledYear` | — | no notice | still posts `cash`/`other_income` | `settleDuePreventedPlanting` vs `coverageVoidForFilings` (`:1259`) | source-verified |

## Trace

Within the prevented-planting path, dedupe is sound: `preventedPlantingClaimKey(policy, event, year)` blocks a multi-day event paying repeatedly, `preventedPlantingDedupeKey` + `preventedPlantingPaidKey` block a re-filed duplicate, and the cumulative/policy acre pools cap total acres. The crop-loss path is once per policy-year and once per crop-year.

Across the two paths, F1 is still open. There is no shared per-event claim identity, and the crop-loss indemnity base (`policy.insuredAcres`) and fraud test (`insuredAcres > plantedAcres * 1.05`) continue to count PP acres. The encumbrance gate that was meant to prevent this is bypassed on the standard opening because every opening field carries zones (`buildStartingState` → `attachRealismZonesToField`), and the zoned planting/harvest paths never call `preventedPlantingEncumbranceAcresForCrop`; `preventedPlantingAcresBlock` also only reads field-level `cropStand`, not `field.zones[].cropStand`. A source-derived sequence is therefore reachable:

1. Enroll a corn policy (APH 205, coverage 0.8, projected price 462 c/bu, harvest price 475 c/bu, 40 acres) and file the acreage report.
2. File `claim_prevented_planting` for 40 acres on an eligible event. `preventedPlantingAcresBlock` sees no field-level stand, so it allows the claim. `insuranceGuaranteeCentsPerAcre = round(205 × 0.8 × 462) = 75,768 c/ac`; PP = `round(75,768 × 0.55) × 40 = 1,666,880 c` ($16,669), scheduled to settle on run day 93.
3. On the same zoned field, `plant_field` and `harvest_field` take the zoned paths (no encumbrance gate); the harvest writes `harvestLog`.
4. On day 365, `indemnityCentsFromPolicy` computes `actualBuPerAcre` from the harvestLog; a zero-yield failure yields `164 × 475 × 40 = 3,116,000 c` ($31,160), and the fraud test does not fire because `insuredAcres (40) ≈ plantedAcres (40)`.
5. Result: $47,829 for the same 40 acre-years (PP + crop loss).

F2 is also still open: `settleDuePreventedPlanting` does not re-check `coverageVoidForFilings` or the policy's status, so a coverage-void condition (for example a late `file_report report_type=insurance_sales_closing`, which raises the latest-day compliance marker above the day-15 sales-closing deadline) denies the crop indemnity in `insuranceSettlementNight` but leaves the planned PP payment untouched.

## Verdict

**Partially functional (source-verified).** Per-path dedupe works; cross-path dedupe does not exist, the encumbrance gate is bypassed on the default zoned opening, and PP settlement skips the coverage-void/status gate.

## Findings

- CIE-04 (Critical) — F1 open: no shared claim identity; the encumbrance gate is bypassed on zoned fields, allowing PP + crop loss double payment.
- CIE-05 (High) — F2 open: `settleDuePreventedPlanting` does not re-check coverage void or policy status.
- CIE-06 (Medium) — `preventedPlantingAcresBlock` ignores `yearIndex` and zone-level stands.
