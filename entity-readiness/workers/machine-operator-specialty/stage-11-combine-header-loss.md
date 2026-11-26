# Stage 11 — Combine setup, header scope and harvest losses

**Gate result: Exposed PASS · Reachable PASS · Executed PARTIAL · Effective PARTIAL · Observable PASS · Settled PASS · Repeatable PARTIAL.**

Combine settings are genuinely consumed at harvest settlement: rotor loss cuts lot quantity, cracked grain downgrades the lot to sample and docks value, and the loss is stamped on the lot. Header crop scope is enforced as a hard refusal at order creation and binding. Two advertised mechanics are not present as described: the priced wrong-header loss path is unreachable because an incompatible header is refused before booking, and the combine setting bounds helper has no live caller, so out-of-window settings are priced rather than rejected. All claims below are **source-verified**.

## Public tool / action and schema

| Public entry | Domain / phase | Registration & availability | Schema surface |
|---|---|---|---|
| `harvest_field` (`tools/registry/field-work.ts:375`) → `createHarvestWorkOrder` (`tools/registry-work-order-harvest.ts`) | `field_work`, `M/A/E` | `fieldWorkToolEntries` at `registry.ts:134` | fallback keys include `fieldId`, `headerId`, `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`, `maturityAtCut` |
| `activate_work_order` (`scheduler.ts:291`) | `scheduler` | scheduler group | `machineId`, `operatorId`, `headerId` and combine-setting keys |
| `configure_machine` (`machinery-configure.ts:19`) | `machinery` | `machineryToolEntries` | binds header/implement with power/header validation |

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Header crop scope checked at harvest order creation (`headerCompatibilityForCrop`, `headerMismatchAtOrder`) | `tools/registry-work-order-harvest.ts:120-159`; `engine/harvest.ts:309` | source-verified |
| Same header gate consumed at binding through `machineCapabilityVerdict` | `engine/scheduler/machine-capability.ts:142-218` (`headerCoversCrop`, `harvestImplementCoversCrop`) | source-verified |
| Incompatible header returns `IMPLEMENT_INCOMPATIBLE` and is refused; `headerMismatchOutcome` loss/dockage only fills the rejection `data` | `machine-capability.ts:169-201`; `engine/harvest.ts:280-294` | source-verified |
| Priced header-mismatch lot path is intentionally unreachable for a legal order | `engine/harvest.ts:296-308` (explicit comment); `effectHeaderMismatch` reads a stamp no legal order sets | source-verified |
| Combine concave/fan/speed/rotor/sieve settings convert to rotor loss and cracked-grain dockage | `engine/harvest.ts:189-239` (`combineLossFromSettings`) | source-verified |
| Loss persisted on the lot: `combineLossApplied`, `rotorLossPct`, `crackedGrainPct`, sample grade, quantity factor | `engine/crop-completion.ts:995-1000,1148-1162,1185-1197` | source-verified |
| `combineSettingsInBounds` exists but has no caller | `engine/harvest.ts:241-258`; grep shows definition only | source-verified |
| Operator skill modulates settled value; fatigue does not | `engine/workforce.ts:650-661`; `engine/crop-completion.ts:1147` | source-verified |
| Machinery-system combine-loss pass avoids double counting | `engine/machinery-system.ts:785-805` (`hasCombineLossApplied` guard) | source-verified |
| Header fit is crop-specific from catalog `crop_scope` | `engine/machinery.ts#headerCoversCrop`; catalog `equipment.json` | source-verified |

## Full trace

1. **Public action:** `harvest_field` (or `start_work_order` with operation `harvest`) creates the order; `configure_machine` binds the header; `activate_work_order` binds machine+operator.
2. **Registration/availability:** non-placeholder, interactive phases; header gate runs only when a catalog is present (engine-level direct callers stay legacy-neutral).
3. **Validation/normalization:** generated closed schemas with header and setting aliases; `validateToolArgs` enforces key shape; `normalizeToolArgKeys` handles snake_case.
4. **Handler:** `createHarvestWorkOrder` checks header `crop_scope` compatibility and `headerMismatchAtOrder`, then reads combine settings into `effectData`; `activateOperationWorkOrder` re-checks `machineCapabilityVerdict`.
5. **Engine mutation:** order `effectData` carries settings and `headerMismatch` flag; completion calls `applyCropWorkOrderCompletion` → `harvestToInventory` mints a graded lot with loss stamps.
6. **Scheduler / Night caller:** `createSchedulerSystem` completes the order (`scheduler/index.ts:1548-1552`) → `applyCropWorkOrderCompletion` (`crop-completion.ts`); Night `applyCombineLoss` (`machinery-system.ts:785`) is a guarded second writer that no-ops when the lot already carries `combineLossApplied`.
7. **Persisted state + invariants:** lot `quantity`, `grade`, `valueCentsPerUnit`, `harvestReport.rotorLossPct/crackedGrainPct`; integer lot quantity invariant (`assertSafeInteger` path in `core/money.ts` / `invariants.ts`).
8. **Observation / alert:** `IMPLEMENT_INCOMPATIBLE` rejection returns `detail`, `mismatchLossPct`, `mismatchDockageCentsPerBu` so the agent sees why; grain quality/lot readouts expose realized test weight and loss.
9. **Ledger / NAV settlement:** lot value flows through `sell_spot`/`sell_direct` state-derived pricing (`engine/markets.ts#sellSpotLot`, `market-sale-paths.ts`) → cash; standing-crop NAV uses `growingCropValueCents` with the single forced-liquidation haircut (`scoring.ts`).

## Gaps carried to `findings-and-fixes.md`

- `F-08` — **Medium.** Either allow an explicit `headerOverride` that stamps `headerMismatch: true` and lets `harvestToInventory` price the mismatch loss, or remove the priced-helper/advertised-loss claim.
- `F-09` — **Medium.** Call `combineSettingsInBounds` at order creation/activation and return `COMBINE_SETTINGS_OUT_OF_BOUNDS`, and add a fatigue term to `workerSkillFactor` or a dedicated harvest-loss factor.
