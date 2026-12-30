# Stage 8 — Evidence and settlement

**Question:** does the closed `q_day` reach zone means, field quality and NAV in a fixed-seed year, or is the whole close cosmetic?

## What the code does (source-verified)

The closed raster reaches valuation and settlement through three paths, all reading `state.gridQuality` written at Night:

1. **Zone/field rollup** — `closeNightChunks` computes `qDayByZone` from the closed `q_day` raster (`grid-tick.ts:1489`) and stores `qDay`, `qDayByZone` and the archive `checksum` in `qualityFields` (`1741`).
2. **Harvest settlement** — `gridQualityFactorFor` multiplies yield and quality at grain harvest (`crop-completion-harvest.ts:735`) and flower cuts (`crop-completion.ts:1434`).
3. **Inventory/NAV** — `zoneCropValues` (`realism/zone-nav.ts:34`) scales growing and perennial zone stand values by `qDayByZone`, which `src/farmbench/engine/scoring.ts:1586` folds into NAV; `observe-views.ts:4306` uses the same factor for explanations.

A fixed-seed year would therefore show `q_day` entering NAV only where a crop is harvested or a growing/perennial stand is marked during the year.

## Runtime evidence and its limits

- Probe P2 (`--seed 1`, 64×64, day 75): closed raster → `qDayByZone` → `state.gridQuality` → `gridQualityFactorFor` all agree.
- Probe P3 (`--seed 1` public dispatcher, day 1): the field is fallow; no Night close happens (`lastNightClosed: null`), so no quality reaches settlement yet — expected, not cosmetic.
- Probe P4: the persisted mid-season replay test passes, so the quality seam survives snapshot/restore.
- **No year-scale probe was run** (task note: ~10 s+ per simulated day; the opening field is 161,800 1 m cells). Short probes plus source verification were used instead.
- **A common fixed-seed artifact cannot close the gap.** `docs/reference/scripted-year-baseline.json` (read by `scripts/reference-year-common.ts`) is `ruleset: "standard"`, `harvestedCropLots: 0`, and has no `gridQuality` data. `bun run farmbench smoke --seed 1` also runs no farm mechanics (`cli/commands/smoke.ts` advances four clock phases and says so).

## Status

- Evidence class: `source-verified` + short `runtime-probed`; **year-scale NAV effect: `not-verifiable-here`**.
- **Not cosmetic:** the wiring from closed raster → zone means → field quality → harvest/valuation → NAV exists and is exercised by unit tests (`p1-spatial-realism.test.ts`, `zone-commit-grid-delta.test.ts`).
- **Missing evidence:** no committed seed-1 realism run demonstrates a nonzero `gridQualityFactor` changing a harvested lot's value or NAV. Add a focused seeded harvest-settlement test (or a small-field 365-day fixture) that records the factor before/after the close (F-06).
