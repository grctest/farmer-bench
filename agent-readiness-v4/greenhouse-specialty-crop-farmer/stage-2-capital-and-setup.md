# Stage 2 — Capital and setup (v4)

## Intended behavior

`prompts/07-greenhouse-specialty-crop-farmer.md` §3.2 require `build_protected_structure` (capital/NAV), `manage_greenhouse enable`, `setGreenhouseClimate` vent/heat/closed modes, nightly energy billing and humidity drift.

## Current state

**Works (source-verified, runtime not re-probed).** `src/farmbench/engine/protected-cultivation.ts` exposes `PROTECTED_STRUCTURES`, `buildProtectedStructure` and the climate helpers. `src/farmbench/engine/greenhouse-climate.ts` exposes `enableGreenhouseClimate`/`setGreenhouseClimate`/`advanceGreenhouseNight`, wired through owner-only Night passes (`src/farmbench/engine/labor-system.ts#runNightDomainPasses:538`, called at `:555`) — G3 fixed.

**G5 FIXED for capital pricing (PARTIAL overall).** Price is now footprint-based: `src/farmbench/engine/protected-cultivation.ts#protectedStructureCostCents:107-115` computes `max(1, round(profile.coveredAcres × capitalCentsPerAcre))`, so a cold frame (0.5 covered acres × 2,400,000¢/acre) costs ~1,200,000¢ rather than pricing all 40 field acres. Structures enter NAV at full `costCents` (`protected-cultivation.ts:209`) and `FORCED_LIQUIDATION_HAIRCUTS` in `src/farmbench/engine/scoring.ts:544` apply only to forced-liquidation NAV. Benchmark profitability reporting is only PARTIAL: the reference is 2/3 profitable (seed 1 −478,835¢) with published flags verified bidirectionally against recomputed profit, and no protected-pure payback band exists.

**Broken/missing — G13 (Low, partial).** `chargeGreenhouseEnergy` still guards on the original `state.finance.cashCents` (`src/farmbench/engine/greenhouse-climate.ts:131`), and protected energy is charged by `advanceGreenhouseNight` (`:169`, `:190`) while `advanceProtectedNight` also totals energy (`src/farmbench/engine/protected-cultivation.ts:229`). The old `degreeHours` dead-code half is FIXED — it now feeds a pressure scale (`greenhouse-climate.ts:220`).

## Fix

Guard energy billing on `next.finance.cashCents`, and consolidate or document the two energy lines.

## Verdict

Structure capital is now affordable and correctly valued; a pre-loop cash guard and duplicate energy line remain hygiene.
