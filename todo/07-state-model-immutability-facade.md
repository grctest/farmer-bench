# 07 — State model, immutability & facade curation

Sources: SMELL-3, SMELL-10 · PRAC-3, PRAC-4.

## Goal

Break the 1246-line `FarmState` hub into owned modules, make immutability real (dev-proven),
curate the public surface through the facade, and replace grep-markers with a real module —
without changing simulation semantics.

## Background (as-is)

- `engine/state/types.ts:1075-1176` (`FarmState`, ~50 optional subsystems), `FieldState:137-258`,
  `HerdState:334-442`; mid-file imports (`:128,445`) hide coupling. Every engine/tool module
  depends on the hub (ISP violation).
- `types.ts:63-76,1074-1176` — 519 `readonly` markers applied inconsistently
  (`FieldState.id/acres` readonly; `LandParcelState.parcelId/acres`, `MachineState.machineId`,
  `HerdState.id/head`, `FinanceState.cashCents` mutable). 580 `...state` sites rely on manual
  per-level spreading; `facade.restoreRun` spreads top level then maps only `fields[].soil`,
  sharing all other nested refs. Only `tools/dry-run.ts` uses `structuredClone`.
- `engine/facade.ts` (4 fns) vs `index.ts:1-682` (127 exports) + `public-engine.ts:1-1079`
  (129 exports): no encapsulation; any importer reaches any engine internals. Ownership unclear
  (`compliance` vs `compliance-system`, `finance` vs `finance-system` vs `finance-upkeep`).
- `REALISM: I begin/end` markers (~23 hits: `scoring.ts:10,600`, `observe.ts:21,56,327,392,879`,
  `registry/clock.ts:2`, `state/nav.ts:50`) interleave ruleset branches inline (e.g. `cropAssetValues`
  branching on `zoneStands.length>0` inside the `computeNav` path).

## End state

1. `state/{core,field,herd,water,...}.ts` modules; `FarmState = FarmCore & Partial<ExtendedSystems>`
   with documented ownership per subsystem. No mid-file imports; dependency direction explicit.
2. Fully `readonly` state (arrays → `readonly T[]`); update discipline via structural-sharing helpers
   (or documented map-pattern); dev gate `deepFreeze(state)` + tick in tests so any nested mutation throws.
3. `index.ts` curated to facade + types; deep internals reachable only via explicit subpaths
   (`package.json` exports). `public-engine.ts` either becomes the curated surface or is deleted in favor of it.
4. `realism/` module behind `rulesetId === 'realism_v1'` (e.g. `realism/zone-nav.ts`); all `REALISM:` markers
   deleted; standard-path behavior provably unchanged (legacy-identical contract tests).

## Step plan

1. Split `types.ts` by extraction (no semantic edits): move interfaces verbatim into owned modules,
   re-export from `state/index.ts` to keep importers green. Then flip `FarmState` to the
   `FarmCore & Partial<...>` alias with a type-level test (assignability both ways for existing fixtures).
2. Add `readonly` modifiers + `deepFreeze` dev gate in tests; fix violations the gate exposes
   (expect several shallow-spread misses — fix each with structural sharing, e.g.
   `livestock: state.livestock.map((h,i)=>i===index?{...h,care}:h)`).
3. Harden `facade.restoreRun` to deep-isolate (or document structural-sharing contract + test that
   mutating the restored run cannot affect the source snapshot).
4. Curate barrels: replace `export *` with explicit allow-list; add `package.json` subpath exports;
   update internal imports to the new paths. Keep a temporary re-export shim if external scripts need it,
   with a removal version noted.
5. Extract `realism/` module: move zone/lot/head branches behind the ruleset flag; delete markers;
   add legacy-identical tests (standard runs bit-identical with/without realism code present).

## Acceptance criteria

- [ ] `state/types.ts` hub dissolved into owned modules; no mid-file imports (lint/grep check).
- [ ] `deepFreeze` gate green across tick tests (no nested mutation).
- [ ] Public barrel is explicit allow-list; `export *` gone from `index.ts`.
- [ ] Zero `REALISM: I begin/end` markers remaining; standard-path legacy-identical tests green.
- [ ] `bun run check` (incl. `arch`, file-size) + `bun test` green.

## Fidelity guardrails

- Type-level refactoring only: simulation outputs (hashes, NAV) must be unchanged. Any hash movement
  here is a bug in the move, not an accepted break — bisect before proceeding.
- Comment policy: enrich moved interfaces in place (task 09 owns the prose pass, but do not delete
  comments during the split).

## Risks / notes

- Highest merge-conflict surface; land after tasks 05–06 so callers are already organized.
- `compliance`/`finance` naming collisions documented in the new module headers (who owns what).
