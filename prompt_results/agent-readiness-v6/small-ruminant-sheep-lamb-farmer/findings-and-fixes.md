# Findings and fixes — small ruminant sheep lamb farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F12-02 — Medium — `shearWool` sets `woolLastShearYearIndex` (animal-enterprises

**Finding (source-verified).** `shearWool` sets `woolLastShearYearIndex` (animal-enterprises.ts:245,255) but never `care.lastShearYearIndex/lastShearDay`, the fields `shearReliefActive` reads (livestock-husbandry.ts:1621-1622, used at :224/:411/:436). Because the shared annual gate (`woolLastShearYearIndex === clock.yearIndex`) blocks `husbandry_task shear` — the only path calling `recordCareTask` with task `shear` (care.ts:416-421) — a flock shorn via `shear_wool` can never receive the advertised heat/flystrike relief that season.

**Fix.** In `shearWool`, call `recordCareTask(state, herdId, 'shear', clock)` before appending the WOOL lot (or set `care.lastShearYearIndex/lastShearDay` directly from `clock`), keeping the single annual gate.

**Positive regression scenario (proposed).** Shear a sheep herd via `shear_wool` in a heat month; assert one WOOL lot and `shearReliefActive(herd, ordinal) === true`, with halved condition loss in the relief window.

**Negative regression scenario (proposed).** Call `shear_wool` twice in one year; assert `ALREADY_SHEARED`, one lot, one care stamp and no doubled relief.

### F12-03 — Medium — `husbandry_task shear` adds wool only to `herd

**Finding (source-verified).** `husbandry_task shear` adds wool only to `herd.productUnits`/`productUnitsByProductId` (animal-care.ts:557-563) and mints no inventory lot; the result publishes `woolLb` and `heatRelief` but no enabling tool (:731-738). `sell_product wool` filters `state.inventory` (registry-livestock-sales.ts:489), so the clip is not saleable until a separate `manage_livestock action:collect` call mints a lot (`DAILY_COLLECT_PRODUCTS.sheep = ['wool']`, registry-livestock.ts:311).

**Fix.** Mint the graded WOOL inventory lot inside the `husbandry_task shear` branch (as `shearWool` does) or return `enablingTool: 'manage_livestock action:collect'` with `product: 'wool'` in the shear result.

**Positive regression scenario (proposed).** Shear via `husbandry_task`; assert a WOOL inventory lot exists and `sell_product product=wool` settles cash without an undisclosed intermediate call.

**Negative regression scenario (proposed).** Attempt `sell_product wool` immediately after shear; assert either success from the minted lot or an explicit enablingTool pointing at collect, never a silent zero-quantity sale.

## Resolved since the prior audit

- **F12-01 resolved and re-verified** — `engine/labor-system.ts#advanceSpeciesChoresNight` gives missed chores and litter/brooder decay a live Night caller.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Changed files: `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/herd-work.ts`, `src/farmbench/engine/animal-enterprises.ts`, `src/farmbench/engine/livestock-sale-gate.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
