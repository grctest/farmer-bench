# Stage 1 - Ruleset parity

Question: does enabling zones and grid leave the canonical hash and opening/final NAV unchanged for `standard`?

## What works

The design intent is explicit: `zoneCropValues` returns null with no live zone stands so scoring falls back to the field stand with no double count - "this is what keeps standard NAV identical with or without realism code" (`lat.md/engine-support.md:73`). The grid tick documents a standard-safety gate: with no `gridRef` on any field it returns the state by reference, bit-identical, and it never writes scalar `FieldState` (`src/farmbench/engine/spatial/grid-tick.ts:1-47`, early skip at `:1160`). `buildStartingState`/facade apply config only for a non-canonical selection (`lat.md/engine-support.md:49`; `src/farmbench/engine/facade.ts:186-200`).

## What is broken

There is no automated parity gate comparing a `standard` run with a realism-enabled run: no code in `src/farmbench/validity/` hashes both. The claim rests on early-return code paths and unit expectations, and the golden canary covers only the standard no-op run (`lat.md/scripts-and-tooling.md:63`). Also `SPATIAL_DEFAULTS` sets `zonesEnabled: true`/`gridEnabled: true` (`src/farmbench/engine/run-config.ts:86-94`), but those two flags have no reader that activates or deactivates systems - the only references are config resolution and state invariants (`run-config.ts:128-129`, `src/farmbench/engine/state/invariants-advanced-systems.ts:408-409`). Activation is driven by `gridRef`/zone data presence instead, so the flags are declarative-only.

## Fix

Add a fixed-seed parity test/gate that runs one state with zones/grid disabled and one enabled, asserting `stateHash` and NAV equality for `standard`; either honour `zonesEnabled`/`gridEnabled` in system assembly or document them as descriptive.

Runtime: not re-probed.
