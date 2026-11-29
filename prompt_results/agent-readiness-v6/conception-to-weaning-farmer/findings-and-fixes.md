# Findings and fixes — the conception-to-weaning farmer (v6 re-run, 2026-11-29)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime probe. Statuses are **source-verified** against current `src/farmbench`. Severity: Critical · High (dead capability/materially misleading/exploitable/major compliance gap) · Medium (partial mechanic/hidden state/agent friction) · Low (localized drift). No fix was applied.

## C-01 — `mortalityCheck` is a compatibility stub, not the mortality engine

- **Severity:** High · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `engine/livestock.ts:171#mortalityCheck` is a compatibility shim delegating to `dailyMortality`; a full scan finds no caller. `engine/livestock-tick.ts:3` explicitly labels `mortalityCheck`/`updateLivestockExtended` as superseded stubs. Live neonatal/shortage mortality flows through `dailyMortality` (`engine/livestock-reserves.ts:194`, callers `livestock-tick-helpers.ts:429`) and `colostrumMortalityInputs` (`engine/livestock-nutrition.ts:347`, caller `livestock-tick-helpers.ts:307`).
- **Why it matters:** A reader citing `mortalityCheck` as the live death mechanism would audit a no-op; the calf-survival edge depends on the reserve/colostrum path instead.
- **Fix (exact symbol):** delete `src/farmbench/engine/livestock.ts#mortalityCheck`, or make `advanceHerdForTick` call it as the single authority and route `dailyMortality` through it.
- **Positive regression:** a missed-colostrum calf increments Night mortality through `colostrumMortalityInputs` exactly once. **Negative regression:** a call to `mortalityCheck` alone leaves herd head unchanged (documented stub).

## C-02 — Timed-AI parturition rows are forecast-only; the real birth clock is `daysBred` (partially closed)

- **Severity:** Medium · **Status:** Partially closed, **source-verified**; runtime not re-probed.
- **Evidence:** `scheduleSyncProtocol` writes a parturition item with `forecastOnly: true` (`engine/advanced-reproduction.ts:415`); `advanceReproductionNight` resolves timed AI at/past the protocol AI day and sets `bred` only when the herd is still open. `BREEDING_WINDOWS` (`engine/livestock-breeding.ts`) is the authority consumed by `advanceHerdGestation` (`livestock-tick.ts:706`). The readout now publishes `calvingDue.dueDay` with `forecastOnly` (`engine/observe-views.ts:1872-1873`, `tools/registry/foundation.ts:571-572`).
- **Why it matters:** An agent treating the scheduled parturition item as the birth trigger will mis-time observation and rebreeding; the forecast row is not a commitment, though it is now labelled as such.
- **Fix (exact symbol):** publish the authoritative `dueDay` derived from `daysBred` alongside `forecastOnly` in `src/farmbench/engine/observe-views.ts`, and keep the parturition row advisory.
- **Positive regression:** a timed-AI cow conceives and `daysBred` advances to the species gestation before calving at Night. **Negative regression:** a natural service in the interim prevents the timed AI from overwriting `bred` and the forecast row does not birth a calf.

## C-03 — Caller `gestationDays` is published but clamped to the species window at breeding

- **Severity:** Medium · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `breedLivestock` accepts `gestationDays`, but `tools/livestock/registry-livestock-husbandry.ts:242,269` resolves `BREEDING_WINDOWS[expected]?.gestationDays ?? gestationDays`, so the catalog/species value wins whenever a window exists; the published schema still lists `gestationDays` (`tools/livestock/livestock.ts:57`).
- **Why it matters:** A caller cannot shorten gestation, but the advertised input is misleading; an agent may believe it controls the due date.
- **Fix (exact symbol):** echo caller `gestationDays` in `ignoredArgs` when a species window is present in `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock`, or remove it from the advertised schema in `livestock.ts#livestockToolEntries`.
- **Positive regression:** breeding a cow with `gestationDays=10` still uses 283 and the due-date readout agrees. **Negative regression:** an unknown species with no window falls back to the published value and the readout flags the provisional basis.

## C-04 — Stale scratch files remain in the source tree (further partially closed)

- **Severity:** Low · **Status:** Partially closed, **source-verified**; runtime not re-probed.
- **Evidence:** `src/farmbench/engine/` still contains `agronomy.ts.new`, `enabling-tool-integrity.ts.wtmp` and `machinery-system.ts.probe` (plus dot-probe files). Previously listed `livestock-value.ts.liv-rio-tmp` and `soil.ts.liv-rio-tmp` are now gone, reducing five to three. Live modules are the `.ts` files.
- **Why it matters:** A source reader could cite a scratch file instead of the current owner of a symbol.
- **Fix (exact symbol):** remove the three scratch files from `src/farmbench/engine/` (they are not part of the build) or move them outside the source tree.
- **Positive regression:** a symbol lookup finds exactly one definition in a `.ts` module. **Negative regression:** a second definition in a scratch file would make caller attribution ambiguous.

## Status changes versus the prior v6 audit

| Prior finding | Status now | Evidence |
|---|---|---|
| C-01 mortalityCheck stub | still open | source-verified (`livestock.ts:171`, `livestock-tick.ts:3`) |
| C-02 parturition forecast-only | still partially closed; `forecastOnly` now published | source-verified (`advanced-reproduction.ts:415`, `observe-views.ts:1872`) |
| C-03 caller gestationDays | still open | source-verified (`registry-livestock-husbandry.ts:269`) |
| C-04 scratch files | further partially closed (5 → 3) | source-verified (direct `engine/` listing) |
