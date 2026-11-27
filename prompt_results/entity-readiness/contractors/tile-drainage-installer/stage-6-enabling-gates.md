# Stage 6 — Quality of service and enabling-tool gates

Verdict: **Partially functional** (the enabling-tool gate exists for spray/plant/drill but not `tiling`; the real drainage effect is gated on a different tool entirely). Evidence class: **source-verified**.

## Evidence matrix

| Claim | Source symbol / file:line | Evidence class | Result |
|---|---|---|---|
| `ENABLING_TOOL_REQUIRED` for immediate use of spray/plant/drill | `machinery.ts:974–993` (`immediateEnabling` map 975–980) | source-verified | pass |
| `tiling` is exempt from that gate and runs a synthetic `till` immediately | `machinery.ts:975–980` (no tiling entry), `1228`, `1287–1308` | source-verified | pass (by design) |
| The enabling expectation for drainage is `install_tile`, not `till` | `field-work.ts:~825–975` (`install_tile`, `installTile` at 948) is the only writer of `tileInstalled`; `tile-drainage.ts#installTile` 95–102 | source-verified | **fail (`TDI-C1`)** |
| Caller cannot declare the field drained by a label at booking time | `hire_contractor` booking item (`machinery.ts:1149–1159`) stores no drainage label; `bookingItem` has only service/field/acres/crew/cost; field effect is derived in `coop-system.ts:328–331` from `supplierId` | source-verified | pass |
| Storm blowout is a real follow-up state | `agronomy-field-weather.ts:127–199`: `stormTileBlowoutProbability` 140–146, `applyTileBlowout` 155, notice 157–170, repair work order 171–196; gated on `drainage.tileInstalled === true` at 128 | source-verified | pass **only for `install_tile` fields**; unreachable from a `tiling` hire (`TDI-C1`) |
| Outlet maintenance / controlled drainage is real | `water-operations.ts#setDrainageOutlet` (tool `manage_water_ops`, `water-operations.ts#waterOpsToolEntries`), `tile-drainage.ts#setOutletBlocked` 105–111, `outletControlFactor` 6–16; live soil-water retention at `agronomy-field-weather.ts:246–265` | source-verified | pass (independent of hire) |
| Repair path clears blowout | `crop-operations.ts#applyFieldOperationCompletion` `repair_tile` branch 1010–1012; `crop-interventions.ts:142` (`repairTileBlowout`), `infrastructure.ts:674`; `tile-drainage.ts#repairTileBlowout` 474–482 | source-verified | pass |

## Full trace

- **Public tool/action + exact schema:** `hire_contractor` (no drainage-design args), `manage_water_ops` (`setDrainageOutlet`), `install_tile` (`spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `wetSpotFraction`, `waterwayFraction`, `tileCondition`, `waterwayCondition` — all in `input-schema-fallbacks.json#tools.install_tile`), `repair_tile` work-order path.
- **Registration / availability predicate:** `hire_contractor` order 72 phase M/A/E; `install_tile` in `field-work.ts#fieldWorkToolEntries`; `manage_water_ops` in `water-operations.ts#waterOpsToolEntries` (scheduler.md notes it resolves at Night).
- **Handler:** `machinery.ts:894–1425`; `field-work.ts:840–973`; `coop-system.ts:321–399`.
- **Engine mutation:** till fields only for `tiling`; `installTile` writes `drainage` only from its own tool. `repairTileBlowout` clears `tileBlowout`/`outletBlocked` and restores condition ≥0.9.
- **Scheduler/Night caller:** blowout pass in `agronomy-field-weather.ts` (field-weather phase pass); repair work order completed by scheduler (`crop-operations.ts:1010`); drainage soil flux at `:250–265`.
- **Persisted state + invariants:** `field.drainage` optional seam (`FieldDrainage`, `tile-drainage.ts:26–49`); `assertFieldDrainage` 319–345 validates fractions/conditions; `agronomy.ts:782` (`tileReopensField`) and `:1067` (`drainedWaterloggingFactor`) consume it.
- **Observation / alert:** `TILE_BLOWOUT` notice (`agronomy-field-weather.ts:157–170`), field readout `tileBlowout`/`effectiveDrainageMmPerDay` (`observe.ts:536–538`), `observability.ts:1155` names `repair_tile` vs `install_tile` as enabling tool. No enabling alert ever names `install_tile` after a `tiling` hire, because the hire produces no drainage need signal.
- **Ledger / NAV settlement:** `install_tile` posts `structures` (`field-work.ts:923–935`); blowout repair cost `tileBlowoutRepairCostCents` (`tile-drainage.ts:445–452`) posted via repair completion. The `tiling` hire posts only `contractor_expense`.
- **Exact source symbols:** `machinery.ts:974–993, 1228, 1287–1308`; `crop-operations.ts:1000–1012, 1091–1180`; `field-work.ts:840–973`; `tile-drainage.ts:6–16, 26–49, 95–111, 319–345, 445–482`; `agronomy-field-weather.ts:127–199, 246–265`; `agronomy.ts:782, 1067`.
- **Evidence class:** source-verified; runtime not re-probed.

## Gates

Exposed **pass** · Reachable **pass** · Executed **pass** · **Effective fail for drainage (`TDI-C1`)** · Observable+recoverable **partial** (honest but no enabling nudge) · Settled+durable **fail for drainage asset** · Repeatable+economical **pass for till**.

Findings: `TDI-C1` (Critical).
