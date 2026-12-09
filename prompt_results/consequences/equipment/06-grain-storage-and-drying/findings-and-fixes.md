# Findings and fixes

## Resolved since prior audit

No prior audit of this folder exists under `prompt_results/`; nothing to mark resolved or still-open.

## F1 — Dust-cleanup and dryer-service recovery have no live caller (High)

- Evidence class: **source-verified**.
- Symbols: `cleanStorageStructure` (`src/farmbench/engine/infrastructure-assets.ts:2103`), `serviceDryer` (`:2514`), `dryerServiceAdjustedBatch` (`:2399`). Grep across `src/farmbench` finds only their definitions, no caller. `dryBatch` returns `DRYER_BROKEN` with `enablingTool: 'repair_dryer'` (`src/farmbench/tools/registry/storage.ts:857`) but no `repair_dryer` tool is registered.
- Why it matters: `applyStorageExplosion` runs at Night (`src/farmbench/engine/infrastructure-assets.ts:3281`) and damages structures/lots/posts liability, but the agent cannot clear the dust that drives the next explosion, and a dryer that goes out of service can never be recovered. This breaks the recoverable gate for two advertised consequences.
- Exact fix: register a `manage_storage` action (or new tool) that calls `cleanStorageStructure`, and a `repair_dryer` tool that calls `serviceDryer`; make `dryBatch` use `dryerServiceAdjustedBatch` so service derate/overflow are priced. Add `cleanStorageStructure`/`serviceDryer` to the enabling-tool resolution test.
- Positive regression: load a bin to dust refusal, call the cleanup tool → dust drops, cost posted once, entry allowed.
- Negative regression: call cleanup twice → second call posts nothing; call `repair_dryer` on a healthy dryer → `PRECONDITION_FAILED`, no charge.
- Re-verified: `infrastructure-assets.ts:2103, 2399, 2514`; `storage.ts:853-858` (source-verified). No callers of any of the three helpers anywhere in `src/` or `tests/`; `applyStorageExplosion` is still invoked at `infrastructure-assets.ts:3281`. `repair_dryer` exists only as the `enablingTool` string.

## F2 - Entry dust gate is dead; `authorizeStorageEntry` never runs (Medium)

- Evidence class: **source-verified**.
- Symbols: `authorizeStorageEntry` (`src/farmbench/engine/infrastructure-assets.ts:2009`); `manage_storage enter_bin` → `performBinEntry` (`src/farmbench/engine/bin-entry.ts:173`) which calls `binEntryAllowed` (`:207`) directly.
- Why it matters: the dust-load refusal and `STORAGE_ENTRY_REFUSED` notice documented in Gate 6 never fire; an agent can enter a high-dust bin. Confined-space (O2/crust/harness/observer) gating still works.
- Exact fix: route `performBinEntry` through `authorizeStorageEntry` (or add the dust check to `binEntryAllowed`'s caller) and assert the refusal notice in a test.
- Positive regression: high dust + valid safety → entry refused with `STORAGE_ENTRY_REFUSED`.
- Negative regression: low dust + valid safety → entry allowed, no refusal notice.
- Re-verified: `infrastructure-assets.ts:2009-2093`; `bin-entry.ts:173-253` (source-verified). `authorizeStorageEntry` has no caller; `storage.ts:2193-2200` explicitly records it as a scope-out for root-cellar entry, but `enter_bin` still bypasses the dust arm.

## F3 (Medium -> High) - On-farm drying fuel is free when no persisted dryer exists

- Evidence class: **source-verified**.
- Symbols: `tools/registry/storage.ts:998` (`fuelCostCents = persistedDryer === undefined ? 0 : dryerFuelCostCents(fuelGallons)`); opening structures `src/farmbench/engine/scenario.ts:119`.
- Why it matters: the opening scenario has no `state.dryer`, so drying has no fuel cost, understating support cost and overstating profitability. The metered fuel path only activates after a dryer asset exists.
- Exact fix: always price fuel via `dryerFuelCostCents`, or seed a persisted dryer in the opening scenario; document which.
- Positive regression: dry a wet lot with no dryer → fuel ledger line posted.
- Negative regression: dry an already-dry lot → `ALREADY_DRY`, no charge.
- Re-verified and re-graded: `storage.ts:998-999`, `:1101-1102` (source-verified). It is not only the opener: no production code ever creates `state.dryer` - grep for `DryerAssetState` finds only the type (`state/types.ts:444, 539`) and the valuation/disposal helpers `dryerResaleValueCents`, `dryerAuctionSettlement`, `withDryerDisposed` (`machinery.ts:1935, 1953, 1964`); only unit tests construct it as an object literal (`tests/unit/entity-readiness/equipment-grain-dryer.test.ts`). So in every real run the dryer is absent forever: metered fuel is always free, `DRYER_BROKEN` can never fire, `serviceDryer` and the dryer resale/auction/disposal helpers are dead, and the `grain_dryer_controller` automation always idles (`automation-effects.ts:433-440`). That is a dead advertised capability plus free drying, so High rather than Medium.

## F4 - Registry heat-damage path diverges from `dryGrainLot`'s dry-bean seam (Low)

- Evidence class: **source-verified**.
- Symbols: `dryBatch` computes `heatShare` from `effectiveDryingAirTempC(persistedDryer)` (`tools/registry/storage.ts:897`, `:905`) then calls `dryGrainLot(lot, targetMoisturePct, rateCentsPerBu)` without a temperature (`:950`), while `dryGrainLot` has its own dry-bean heat branch keyed on `dryingTempC` (`src/farmbench/engine/drying.ts:516`).
- Why it matters: two heat-damage authorities exist; a dry-bean overheat is priced by the registry stamp, not the lot-level stamp, risking divergent grade/value handling. No money mint was proven.
- Exact fix: pass the resolved air temperature into `dryGrainLot`, or remove the registry reimplementation and rely on one seam.
- Positive regression: dry beans above 35 C → `heat_damaged` grade with one dock.
- Negative regression: safe re-dry → residual dock preserved, no second dock.
- Re-verified: `storage.ts:897, 905-911, 950, 1076-1084`; `drying.ts:450-603` (source-verified). Both the full and the capacity-capped branch call `dryGrainLot` without `dryingTempC`, so the engine bean seam at `drying.ts:516-597` never runs from the registry.

## New findings (enhancement pass)

## NEW-01 - `NO_DRYER_FUEL` names a refuel tool that cannot refuel the dryer

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `tools/registry/storage.ts:994` and `:1097` (`enablingTool: 'refuel_generator'`); `tools/registry/infrastructure.ts:699-779` (`refuel_generator`).
- **Why it matters:** the only registered refuel tool raises `extendedSystems.power.generatorFuelL`, not `state.dryer.fuelGallonsAvailable`, and no tool anywhere writes dryer fuel. If a persisted dryer with metered fuel ever existed, the `NO_DRYER_FUEL` refusal would name a recovery that cannot clear it. Shares F3's root cause (the dryer lifecycle is unwired) but is a distinct wrong-enabling-tool defect.
- **Exact fix:** add a dryer-fuel action (or point the code at a real dryer refuel handler) and only name it in `NO_DRYER_FUEL`.
- **Positive regression:** dryer with 0 gal fuel, `refuel dryer` → fuel rises, cost posts once, `dry_batch` succeeds.
- **Negative regression:** `refuel_generator` does not change `state.dryer.fuelGallonsAvailable`.

## Enhancement pass summary

| ID | Disposition | Note |
|---|---|---|
| F1 | Confirmed | Symbols still present and callerless; explosion Night caller live |
| F2 | Confirmed | `authorizeStorageEntry` still has no caller; `performBinEntry` uses `binEntryAllowed` only |
| F3 | Corrected | Medium -> High: no production path ever creates `state.dryer` |
| F4 | Confirmed | Registry still calls `dryGrainLot` without `dryingTempC` |
| NEW-01 | New | `NO_DRYER_FUEL` names `refuel_generator`, which cannot refuel a dryer |

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-DRY-FUEL` - Drying fuel charged when no persisted dryer. Source: `engine/drying.ts; tools/registry/storage.ts`. Test: `tests/unit/engine/enh-drying-fuel.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
