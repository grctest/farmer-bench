# Stage 6 — Tick-set assertion

`assertSameSystemSet` must be invoked on real tick runs to catch a drifting system set.

## Intent (docs)

`lat.md/architecture.md#Rulesets and comparability` — "assertSameSystemSet compares system names exactly, so no run can silently drop or add a physics slot."

## Source-verified chain

- `src/farmbench/engine/tick.ts#assertSameSystemSet:113-127` maps systems to names and throws if any expected name is missing or any actual name is extra. It compares names only, so a replaced climate/shock instance in the same slot still passes — intentional per its comment (`:108-112`).
- Live caller: `tick.ts#runTick:80-89` calls it whenever `expected !== undefined`; `runTick` also enforces canonical order and uniqueness via `validateSystemOrder:130-149`.
- Session chain: `runner/phase-advance.ts#advanceSessionPhase:98-105` → `facade.ts#endPhase:268-323` → `runTick(run.state, resolvedSystems, {seed}, resolvedExpected, {validate})` at `facade.ts:317`. `endPhase` receives `session.systems` and `session.expectedSystems` from `advanceSessionPhase:105`, which were captured at session creation (`dispatcher.ts:423-424`).
- `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`) lists 16 slots; `scoring`/`observation` are reporting passes, not tick systems (`:19-20`).

## Verdict

**Functional.** Every phase advance through the dispatcher runs the exact-name assertion. Note the assertion compares against a snapshot captured at session creation (F3); it would not notice a catalog change mid-session, but no public tool mutates the catalog.
