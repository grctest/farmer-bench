# Step 4 — Keep frozen values frozen

The prompt forbids rounding, merging or relocating frozen contracts. Every literal in this audit was checked against the frozen sets documented in `lat.md/design-decisions.md` and `lat.md/core-primitives.md`.

## Frozen values — source-verified current state

| Constant | Current value | Constraint |
|---|---|---|
| `core/calendar.ts#DAYS_PER_CROP_YEAR` (:12) | `365` | `lat.md/core-primitives.md:39`: changing invalidates golden hashes |
| `core/calendar.ts#PHASES_PER_DAY` (:21) | `4` | with the above gives `TICKS_PER_CROP_YEAR = 1460` (:30) |
| `engine/tick.ts#CANONICAL_SYSTEM_ORDER` (:26) | 16 slots: clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation | `lat.md/design-decisions.md#Comparability contracts`; reorder/subset throws in `assertSameSystemSet` |
| `engine/clock.ts#PHASE_WINDOWS` (:20) | startHour 6/12/17/21; maxRounds 5/4/4/… | phase boundary contract; values unchanged by any proposal |
| `core/rng.ts#RNG_STREAMS` (:7) | ~80 fixed stream names | seed/stream/day/phase/index addressing; adding a draw changes hashes |
| `core/errors.ts#ERROR_CODES` (:22) | 39 codes | closed protocol vocabulary; one message per code |
| `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` (:31) | closed canonical set | agent-visible code set; never re-inline |
| `catalog/loader.ts` `startingAcres !== 40` | `40` | opening-scenario anchor; preserve exactly |

## Safeguards applied to the proposals

1. `365` is reused from `core/calendar.ts`, never rewritten as `365.0` or recomputed.
2. `21`, `24`, `40`, `200`, `66.5` keep their exact numeric form; no rounding to "nicer" values.
3. No two constants are merged: the 21-day re-entry window is distinct from the 365-day stride, and the 128-character seed cap is distinct from argument-count guards.
4. No calibrated catalog value is renamed into a "truth" constant; provisional values stay tagged with provenance.
5. `CANONICAL_SYSTEM_ORDER`, `RNG_STREAMS`, `ERROR_CODES` and `CANONICAL_TOOL_ERROR_CODES` are referenced, not edited.

## Verification implication

All proposals are value-preserving, so golden hashes and `docs/reference/scripted-year-baseline.json` should be unchanged after implementation. The canonical checks (`bun run golden`, `bun run reference:check`) could not be run here; this is a source-level expectation, not a runtime-probed result.
