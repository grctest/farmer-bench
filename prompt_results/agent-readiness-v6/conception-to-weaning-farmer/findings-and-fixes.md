# Findings and fixes — the conception-to-weaning farmer

Severity: **Critical** · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, agent friction) · **Low** (localized schema/document/helper drift).

Every finding states the exact current source location, the fix, and a positive and negative regression scenario. Statuses are **source-verified** against current `src/farmbench`; no runtime probe was executed.

## C-01 — `mortalityCheck` is a compatibility stub, not the mortality engine

- **Severity:** High
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `mortalityCheck` is defined at `engine/livestock.ts:171` and a full source scan finds no caller. Live neonatal/shortage mortality flows through `dailyMortality` (`engine/livestock-reserves.ts`, callers in livestock-tick-helpers.ts and livestock.ts) and `colostrumMortalityInputs` (`engine/livestock-nutrition.ts`, caller in livestock-tick-helpers.ts).
- **Why it matters:** A reader citing `mortalityCheck` as the live death mechanism would audit a no-op; the persona's calf-survival edge depends on the reserve/colostrum path instead.
- **Fix:** Delete `mortalityCheck` or make `advanceHerdForTick` call it as the single authority and route `dailyMortality` through it.
- **Positive regression:** A missed-colostrum calf increments Night mortality through `colostrumMortalityInputs` exactly once.
- **Negative regression:** A call to `mortalityCheck` alone leaves herd head unchanged (documented stub).

## C-02 — Timed-AI parturition rows are forecast-only; the real birth clock is `daysBred` (partially closed)

- **Severity:** Medium
- **Status:** Partially closed — **source-verified**; runtime not re-probed.
- **Evidence:** `scheduleSyncProtocol` writes a parturition item with `forecastOnly: true` (`engine/advanced-reproduction.ts:415`); `advanceReproductionNight` resolves timed AI at or past the protocol AI day and only sets `bred` when the herd is still open. `BREEDING_WINDOWS` (`engine/livestock-breeding.ts:36`) is the authority consumed by `advanceHerdGestation` (livestock-tick.ts) and `advanceGestation`. The readout now publishes `calvingDue.dueDay` with `forecastOnly` (`engine/observe-views.ts:2136-2144`).
- **Why it matters:** An agent that treats the scheduled parturition item as the birth trigger will mis-time observation and rebreeding; the forecast row is not a commitment, though it is now labelled as such.
- **Fix:** Publish the authoritative `dueDay` derived from `daysBred` alongside `forecastOnly`, and keep the parturition row advisory.
- **Positive regression:** A timed-AI cow conceives and `daysBred` advances to the species gestation before calving at Night.
- **Negative regression:** A natural service in the interim prevents the timed AI from overwriting `bred` and the forecast row does not birth a calf.

## C-03 — Caller `gestationDays` is published but clamped to the species window at breeding

- **Severity:** Medium
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `breedLivestock` accepts `gestationDays`, but `tools/livestock/registry-livestock-husbandry.ts:249-276` resolves `BREEDING_WINDOWS[expected]?.gestationDays ?? gestationDays`, so the catalog/species value wins whenever a window exists; the published schema still lists `gestationDays` (`tools/livestock/livestock.ts:57`).
- **Why it matters:** A caller cannot shorten gestation, but the advertised input is misleading; an agent may believe it controls the due date.
- **Fix:** Echo caller `gestationDays` in `ignoredArgs` when a species window is present, or remove it from the advertised schema.
- **Positive regression:** Breeding a cow with `gestationDays=10` still uses 283 and the due-date readout agrees.
- **Negative regression:** An unknown species with no window falls back to the published value and the readout flags the provisional basis.

## C-04 — Stale scratch files remain in the source tree (partially resolved)

- **Severity:** Low
- **Status:** Partially closed — **source-verified**; runtime not re-probed.
- **Evidence:** `src/farmbench/engine/` still contains `agronomy.ts.new`, `enabling-tool-integrity.ts.wtmp`, `livestock-value.ts.liv-rio-tmp`, `machinery-system.ts.probe`, `soil.ts.liv-rio-tmp`. The previously listed `machine-capability.ts.rio-tmp` is gone. Live modules are the `.ts` files.
- **Why it matters:** A source reader could cite a scratch file instead of the current owner of a symbol.
- **Fix:** Remove the five scratch files from `src/` (they are not part of the build) or move them outside the source tree.
- **Positive regression:** A symbol lookup finds exactly one definition in a `.ts` module.
- **Negative regression:** A second definition in a scratch file would make caller attribution ambiguous.
