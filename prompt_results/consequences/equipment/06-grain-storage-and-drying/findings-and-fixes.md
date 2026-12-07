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

## F2 — Entry dust gate is dead; `authorizeStorageEntry` never runs (Medium)

- Evidence class: **source-verified**.
- Symbols: `authorizeStorageEntry` (`src/farmbench/engine/infrastructure-assets.ts:2009`); `manage_storage enter_bin` → `performBinEntry` (`src/farmbench/engine/bin-entry.ts:173`) which calls `binEntryAllowed` (`:207`) directly.
- Why it matters: the dust-load refusal and `STORAGE_ENTRY_REFUSED` notice documented in Gate 6 never fire; an agent can enter a high-dust bin. Confined-space (O2/crust/harness/observer) gating still works.
- Exact fix: route `performBinEntry` through `authorizeStorageEntry` (or add the dust check to `binEntryAllowed`'s caller) and assert the refusal notice in a test.
- Positive regression: high dust + valid safety → entry refused with `STORAGE_ENTRY_REFUSED`.
- Negative regression: low dust + valid safety → entry allowed, no refusal notice.

## F3 — On-farm drying fuel is free when no persisted dryer exists (Medium)

- Evidence class: **source-verified**.
- Symbols: `tools/registry/storage.ts:998` (`fuelCostCents = persistedDryer === undefined ? 0 : dryerFuelCostCents(fuelGallons)`); opening structures `src/farmbench/engine/scenario.ts:119`.
- Why it matters: the opening scenario has no `state.dryer`, so drying has no fuel cost, understating support cost and overstating profitability. The metered fuel path only activates after a dryer asset exists.
- Exact fix: always price fuel via `dryerFuelCostCents`, or seed a persisted dryer in the opening scenario; document which.
- Positive regression: dry a wet lot with no dryer → fuel ledger line posted.
- Negative regression: dry an already-dry lot → `ALREADY_DRY`, no charge.

## F4 — Registry heat-damage path diverges from `dryGrainLot`'s dry-bean seam (Low)

- Evidence class: **source-verified**.
- Symbols: `dryBatch` computes `heatShare` from `effectiveDryingAirTempC(persistedDryer)` (`tools/registry/storage.ts:897`, `:905`) then calls `dryGrainLot(lot, targetMoisturePct, rateCentsPerBu)` without a temperature (`:950`), while `dryGrainLot` has its own dry-bean heat branch keyed on `dryingTempC` (`src/farmbench/engine/drying.ts:516`).
- Why it matters: two heat-damage authorities exist; a dry-bean overheat is priced by the registry stamp, not the lot-level stamp, risking divergent grade/value handling. No money mint was proven.
- Exact fix: pass the resolved air temperature into `dryGrainLot`, or remove the registry reimplementation and rely on one seam.
- Positive regression: dry beans above 35 C → `heat_damaged` grade with one dock.
- Negative regression: safe re-dry → residual dock preserved, no second dock.
