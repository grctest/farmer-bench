# Step 1 — Find floating promises

No floating promises were found. The two `void` calls in `livestock-cohorts.ts` discard synchronous numbers, not promises, so the gate is correctly green.

## Evidence

- **runtime-probed:** `bun run floating-promises` EXIT=0 — `No floating promises found`. The checker uses the repository TypeScript program (`scripts/check-floating-promises.ts`) rather than Biome's nursery rule.
- **source-verified:** `src/farmbench/engine/livestock-cohorts.ts:1019-1020`:
  ```
  void missedMilkingFactor(Math.min(3, missedSessions));
  void mastitisSccUplift(cow.scc ?? 100, 0);
  ```
  Both helpers are synchronous number calculators (`dairy-operations.ts`), and `mastitisSccUplift` is used with its result at `livestock-cohorts.ts:1079`. These are dead pure computations (S1), not async defects.
- **source-verified:** async seams `providers/session.ts#runProviderDay` (`:325`), `persistence/archive.ts#writeRunArchiveManifest` (`:212`), `season/orchestration.ts#orchestrateSeason` (`:177`) are awaited through their callers; no fire-and-forget call was found.

## Proposed work

Delete or thread the two dead calls (S1). Do not add a `void` suppression to silence a real floating promise.
