# Stage 6 — Consequences

**Goal:** trace completed-spray REI closure, `SAFETY_BLOCK`, supervisor-override illness/WPS consequences, drift complaints and standing, efficacy loss, resistance accumulation, inventory/ledger cost and PHI harvest handling; verify gated and ungated passes differ in persisted state and cash.

## Evidence matrix

| Consequence | Unzoned path | Default zoned path (opening field) | Evidence |
|---|---|---|---|
| Field REI stamp + `SAFETY_BLOCK` | yes | **no** (field.rei never set) | `source-verified`: `crop-operations.ts:1148-1188`; activation `registry-work-order-activation.ts:805-830`; F-01 |
| Supervisor override illness/WPS | yes at activation when REI active | unreachable (no REI stamp) | `source-verified`: `registry-work-order-activation.ts:811-905`; `reiOverrideConsequence` `application-constraints.ts:1435-1450` |
| Drift complaints → standing → notice | yes | **no** | `source-verified`: `applySprayDriftComplaints` only called from `crop-operations.ts:1296`; zone commit has no call |
| Stop-rule breach priced | yes | **no** | `source-verified`: `priceSprayStopBreach` at `crop-operations.ts:1280`; zone commit has no call |
| Standing multiplier on spray cost | yes | **no** | `source-verified`: `pricedHandlingCents` in `crop-operations.ts:950-962` |
| Inventory consumed | yes | yes | `source-verified`: `crop-operations.ts:900-935`; `crop-zone-commit.ts:2155-2189` |
| Ledger `crop_protection` debit / `inventory` credit | yes | **no** (inventory value just disappears) | `source-verified`: `crop-operations.ts:963-1000`; `consumeSpray` has no `postLedgerEntry` |
| Under-rate / resistance penalty | yes | partial (zone resistance updated; field-level `weedSeedbank` not) | `source-verified`: `subLabelRateOutcome` / `sprayOutcomeForCell` |
| Efficacy loss (streaky, drift, scouting, rainfast, tank mix) | yes | partial (`sprayOutcomeForCell` with setup/scout/drift) | `source-verified`: `crop-operations.ts:1070-1140`; `spatial-nutrients-spray-health.ts:820-900` |
| PHI at harvest | priced downgrade + violation | **silent skip** of the zone if `isZonePhiBlocked` | `source-verified`: `crop-completion-harvest.ts:939-968, 1531`; `crop-zone-commit.ts:1364-1374` |
| Violations → Night inspection fine | yes | yes (recorded at booking) | `source-verified`: `applySprayLabelChecks` + `inspectionLotteryNight` |
| Weather/observation alerts | yes | partial | `source-verified`: `observe.ts:617-639` |

## Complete trace

- **REI closure:** completion computes `reiUntilTick = reiUntilTickFromHours(completedClock.ticks, 12)` and writes `field.rei` (`crop-operations.ts:1148-1188`). Activation of any order on that field calls `reiEntryBlocked(field.rei.untilTick, clock.ticks)`; if active and no supervisor override, returns `SAFETY_BLOCK` with `untilTick` (`registry-work-order-activation.ts:805-830`). With `supervisorOverride:true` + `reiAcknowledgedBy`, `reiOverrideConsequence` records `spray_label` violation, `REI_OVERRIDE_ILLNESS` notice, worker fatigue +15, morale −10, 2-day injury, and stamps `field.rei.override` (`application-constraints.ts:1435-1450`; `activation.ts:834-905`). On zoned fields none of this runs because no field REI is written (F-01). `reiEntryOutcome` (`crop-interventions.ts:457-500`) duplicates the logic but has no production caller (F-09).
- **Drift complaints:** on the unzoned completion path, `applySprayDriftComplaints` builds `sprayPassGeometry` (field weather, `driftSetbackDistanceM`), computes `sprayDriftExposureFromGeometry` → `driftDepositionFactor`, rolls a seeded exposure, calls `recordDriftComplaint` with `sprayComplaintMagnitude`, and writes `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` (`crop-interventions.ts:344-450`). Standing drains via `recordNeighbourComplaint`/`complaintStandingDelta` (clamped 0..100) and returns through `pricedSprayStandingMultiplier` on the next spray (`work-order-planning.ts:556+`). On the zoned path there is no drift complaint call (F-01).
- **Efficacy loss:** `sprayCoverageEfficacy` (setup, scouting, sub-label, drift, washoff) and `sprayRainWashoffFactor` run at unzoned completion (`crop-operations.ts:1070-1140`); `weedSeedbank`, `sprayDamage`, `sprayApplications`, `beneficials` are updated. Zoned commits use `applySprayToZones` → `sprayOutcomeForCell` per zone (`spatial-nutrients-spray-health.ts:820-900`). `sprayEfficacyForField` at harvest reads only hygiene multiplier + overapply/overlap (`agronomy-spray-efficacy.ts`), not the per-pass `efficacyFactor`, so streaky/drift washoff loss affects only weed seedbank/resistance, not harvest pest control.
- **Resistance accumulation:** `applySprayLabelChecks` returns `modeOfAction` (from `productMode`), `withRecordedSprayMode` persists it on `effectData`, and `fieldMoaResistance` / `fieldMoaResistanceDetail` recompute from completed passes with `resistanceFactorAfterSpray` (`agronomy.ts:627-760`). `sprayThresholdBlock` refuses at `RESISTANCE_SPRAY_GATE = 0.9` and the `resistance` number is returned in the booking response. `resistanceFactorAfterSpray` is also invoked inside zoned `applySprayToZones`.
- **Inventory / ledger cost:** unzoned path posts a balanced entry — debit `crop_protection`, credit `inventory` (value taken), optional `accounts_payable` shortfall, optional `cash` standing delta (`crop-operations.ts:963-1000`); the flash cash field is refreshed from the ledger. Zoned path `consumeSpray` removes inventory value but posts no ledger entry, so P&L misses the expense (F-01).
- **PHI harvest:** unzoned completion loops every completed spray on the field, computes `harvestAllowedOrdinal`, and if violated sets the lot `grade: 'sample'` and records `spray_label` (`crop-completion-harvest.ts:939-968, 1528-1535, 1850+`). Zoned harvest checks `isZonePhiBlocked(zone)` and silently returns the input state for that zone (`crop-zone-commit.ts:1364-1374`) — no notice, no grade downgrade, and the order can still complete (F-04 / F-17).
- **Ledger / NAV:** unzoned spray expense and harvest grade both flow into `scoreFarmRun` via ledger and lot value (`engine/scoring.ts#scoreFarmRun`); zoned spray expense does not post. `assertStateInvariants` runs on every non-readonly state change but has no REI/plant-back/annual-rate invariant (`state/invariants.ts`).
- **Evidence class:** `source-verified`.

## Verdict

**Not functional on the default path.** The consequence chain is fully implemented in `crop-operations.ts` and `crop-completion-harvest.ts`, but the opening field is always zoned, and the scheduler skips `applyCropWorkOrderCompletion` for zoned D/E operations (F-01). As a result a legal and an illegal spray differ only in booking-time violations and zone-plot nutrients/weed seedbank — not in REI, drift complaints, standing, stop-breach pricing, plant-back stamps or the crop-protection ledger. Related findings: F-01, F-02, F-04, F-06, F-09, F-15.

