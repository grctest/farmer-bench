# Findings and fixes — the conception-to-weaning farmer

Severity: **Critical** (core-loop blocker, corruption, crash, mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, agent friction) · **Low** (localized schema/document/helper drift).

Every finding states the exact source location, the fix, and a positive and negative regression scenario. Status is source-verified as of this audit; no runtime probe was executed.

## C-01 — `mortalityCheck` is a compatibility stub, not the mortality engine

- **Severity:** High
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `mortalityCheck` is defined at `engine/livestock.ts:171`; the only other occurrence is the comment in `engine/livestock-tick.ts:3`: "updateLivestockExtended/mortalityCheck are superseded stubs (the live tick ...)". Live neonatal/shortage mortality flows through `dailyMortality` (`engine/livestock-reserves.ts:194`, callers in livestock-tick-helpers.ts and livestock.ts) and `colostrumMortalityInputs` (`engine/livestock-nutrition.ts:347`, caller in livestock-tick-helpers.ts).
- **Why it matters:** A reader citing `mortalityCheck` as the live death mechanism would audit a no-op; the persona's calf-survival edge depends on the reserve/colostrum path instead.
- **Fix:** Delete `mortalityCheck` or make `advanceHerdForTick` call it as the single authority and route `dailyMortality` through it.
- **Positive regression:** A missed-colostrum calf increments Night mortality through `colostrumMortalityInputs` exactly once.
- **Negative regression:** A call to `mortalityCheck` alone leaves herd head unchanged (documented stub).

## C-02 — Timed-AI parturition rows are forecast-only; the real birth clock is `daysBred`

- **Severity:** Medium
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `scheduleSyncProtocol` writes a parturition item with `forecastOnly: true` (`engine/advanced-reproduction.ts:415`); `advanceReproductionNight` resolves timed AI at or past the protocol AI day and only sets `bred` when the herd is still open (`engine/advanced-reproduction.ts:214`, called by labor-system.ts). `BREEDING_WINDOWS` (`engine/livestock-breeding.ts:36`) is the authority consumed by `advanceHerdGestation` (caller in livestock-tick.ts:663) and `advanceGestation` (:61, called by registry-livestock-husbandry.ts).
- **Why it matters:** An agent that treats the scheduled parturition item as the birth trigger will mis-time observation and rebreeding; the forecast row is not a commitment.
- **Fix:** Publish `forecastOnly` and the authoritative `dueDay` derived from `daysBred` in `get_advanced_reproduction_status`, and keep the parturition row advisory.
- **Positive regression:** A timed-AI cow conceives and `daysBred` advances to 283 before calving at Night.
- **Negative regression:** A natural service in the interim prevents the timed AI from overwriting `bred` and the forecast row does not birth a calf.

## C-03 — Caller `gestationDays` is published but clamped to the species window at breeding

- **Severity:** Medium
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `breedLivestock` accepts `gestationDays`, but `registry-livestock-husbandry.ts:249-276` resolves `BREEDING_WINDOWS[expected]?.gestationDays ?? gestationDays`, so the catalog/species value wins whenever a window exists; the published schema still lists `gestationDays` (`livestock.ts:57`).
- **Why it matters:** A caller cannot shorten gestation, but the advertised input is misleading; an agent may believe it controls the due date.
- **Fix:** Echo caller `gestationDays` in `ignoredArgs` when a species window is present, or remove it from the advertised schema.
- **Positive regression:** Breeding a cow with `gestationDays=10` still uses 283 and the due-date readout agrees.
- **Negative regression:** An unknown species with no window falls back to the published value and the readout flags the provisional basis.

## C-04 — Repository contains stale duplicate engine files that could mislead a source audit

- **Severity:** Low
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `src/farmbench/engine/` contains `agronomy.ts.new`, `machinery-system.ts.probe`, `machine-capability.ts.rio-tmp`, `livestock-value.ts.liv-rio-tmp`, `soil.ts.liv-rio-tmp`, `enabling-tool-integrity.ts.wtmp`. The live modules are the `.ts` files; `lat.md/navigation.md` points to them.
- **Why it matters:** A source reader could cite a temp file instead of the current owner of a symbol.
- **Fix:** Remove the scratch files from `src/` (they are not part of the build), or move them outside the source tree.
- **Positive regression:** A symbol lookup finds exactly one definition in a `.ts` module.
- **Negative regression:** A second definition in a `.tmp` file would make caller attribution ambiguous.

