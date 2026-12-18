# Stage 2 — Shock rolling

**Question:** does `rollSupplyShocks` draw seeded shocks from the catalog on a
live caller?

**Verdict: LIVE BUT EMPTY AT THE CANONICAL SEEDS.** The wiring is real; the
lottery outcome at `--seed 1` (and at the committed reference seeds) is zero
shocks for the whole 365-day season.

## Expected from the docs

- `lat.md/events-markets.md` (Supply shocks and competitors): shocks are pure
  functions of seeded state; the runner arena and engine tick see identical
  opening economics.
- `lat.md/catalog-domains.md`: the supply-shock catalog is a validated domain
  table, and bundle assembly rejects category references no product belongs to.
- `lat.md/simulation.md` (Determinism): all draws are addressed by
  seed/stream/day/phase/index.

## What works (source-verified)

- `src/farmbench/engine/supply-shocks.ts#advanceSupplyShocks` expires records
  (`expireSupplyShocks`), and when `supplyShocks.lastUpdateYearIndex !==
  clock.yearIndex` calls `rollSupplyShocks` with `day: 1` and the run seed. It
  creates records only for definitions that rolled and are not already active,
  then appends start/expiry notices (`appendShockNotices`) and re-validates
  exposure (`revalidateSupplyShockExposure`).
- `src/farmbench/engine/supply-shocks.ts#createSupplyShockSystem` wraps it as the
  `supplyShocks` `TickSystem`.
- Live-caller chain: `src/farmbench/runner/dispatcher.ts#createSession` →
  `src/farmbench/engine/systems.ts#catalogSystemOptions` → `createSupplyShockSystem`
  (when `catalog.supplyShocks` exists) → `createStandardSystems` pushes it →
  `runTick` → `advanceSupplyShocks` → `rollSupplyShocks`.
- `src/farmbench/catalog/loader.ts#buildCatalogBundle` loads
  `src/farmbench/catalog/supply-shocks.ts#loadSupplyShockCatalog` from
  `src/farmbench/catalog/data/supply-shocks/shocks.json` and cross-checks
  `affected_product_categories` against the product catalog
  (`loader.ts` `assertSupplyShockReferences`, line ~845).

## Fixed-seed probes (runtime-probed)

`rollSupplyShocks({seed, definitions, yearIndex, day: 1})`:

| seed | year 0 (the scored season) | year 1 | year 2 |
|---|---|---|---|
| 1 | — | — | — |
| 2 | — | — | — |
| 3 | — | `shock-fertilizer-spike` | — |

Seed 1 stays empty through year 4 as well; seed 2 first rolls in year 4 and
seed 3 first rolls in year 1.

- `advanceSupplyShocks` on a real `createRun({seed:'1'})` state at
  `{yearIndex: 0, day: 1}`: `started: []`, `records: 0`.
- Sweeping seeds 1–100 at year 0: only 24 seeds roll any shock. Seeds 1–6 roll
  none; the first is seed 7 (`shock-parts-shortage`). Seed 10 rolls
  `shock-fuel-rationing`; seed 13 rolls `shock-fertilizer-spike`.
- Seed 1 with `frequencyMultiplier: 2.5` (stress) does roll
  `shock-fertilizer-spike` in year 0, proving the draw is seeded and the catalog
  is consumable.

The catalog's annual probabilities are 0.05, 0.08, 0.10, 0.04, 0.03 and 0.04
(sum 0.34), so roughly two years in three are shock-free by construction. The
canonical seed happens to be one of them for at least five consecutive years.

## Gaps

- **S1 (High):** a fixed-seed 365-day season at `--seed 1` never exercises
  rolling, records, multipliers or rationing. The committed reference seeds are
  `['1','2','3']` (`scripts/reference-year-common.ts#REFERENCE_SEEDS`) and the
  counterfactual lens seed is `'3'`
  (`src/farmbench/runner/scenario-library.ts#LENS_COUNTERFACTUAL_FALLBACK_SEED`);
  none of them rolls a year-0 shock at standard difficulty.
- **S4 (Medium):** `advanceSupplyShocks` reads
  `input.state.runConfig?.shockFrequencyMultiplier` directly. `resolveRunConfig`
  stores that field only when it is ≤ 1 (`src/farmbench/engine/run-config.ts`
  lines ~287–289), so hard (1.5) and stress (2.5) runs roll at 1.0. The event
  system does it correctly with `shockFrequencyMultiplierFor`
  (`src/farmbench/engine/events.ts`, line ~1241).
- **S15 (Low):** the lifecycle drivers force `shockFrequencyMultiplier: 2` or
  `3` into `runConfig` (`src/farmbench/runner/lifecycle-drivers.ts` lines 850,
  861, 1235), but the run-config invariant bounds that field to [0, 1]
  (`src/farmbench/engine/state/invariants-advanced-systems.ts` line 522). The
  only in-repo high-frequency setups are therefore invalid states if validated.

## Fixes

1. **Guarantee a shock-bearing season** (S1): either normalise the annual draw
   so one shock per year is selected by weight when no Bernoulli arm fires, or
   publish a shock-bearing benchmark seed set (seeds 7+ verified) and use it for
   seasons and reference lenses. A guaranteed draw keeps determinism: pick by a
   second seeded index over the catalog, never by wall clock.
2. Use `shockFrequencyMultiplierFor(input.state.runConfig)` inside
   `advanceSupplyShocks` (S4), matching `events.ts`.
3. Replace the out-of-range driver overrides with a dedicated, validated option
   (e.g. `createSupplyShockSystem({frequencyMultiplier})`) (S15).
