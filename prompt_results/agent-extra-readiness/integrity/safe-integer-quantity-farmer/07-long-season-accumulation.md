# Stage 7 — Long-season accumulation

## Question

Does a fixed-seed year of accumulated conversions avoid fractional or unsafe values?

## Intended contract (docs)

`lat.md/core-primitives.md#Numerics, errors, and fallbacks` (line 35) says `roundHalfEven` and `compensatedSum` avoid drift in long folds. `lat.md/simulation.md#Determinism` (lines 19–23) promises bit-identical replay via stream-addressed draws. `lat.md/invariants.md#Invariant hub` (line 5) says corruption fails fast on every tick and persisted read. The persona (prompt §2) runs a full 365-day season buying, selling, and converting lots.

## Observed 365-day evidence (all `--seed 1`)

| Observable | Value | Source |
|---|---|---|
| Dispatcher loop iterations | 1460 | `main.ts` probe |
| Advancing calls | 1460 (`end_phase:OK` 1095, `end_day:OK` 365) | `main.ts` probe |
| Final clock | `yearIndex: 1, day: 1, phase: morning, ticks: 1460` | `main.ts` probe |
| Final cash | 8,240,845 cents (safe integer) | `main.ts` probe |
| Inventory lots at end | 4 | `main.ts` probe |
| Fractional/unsafe lots at end | `[]` | `main.ts` probe |
| Hub assertion on final state | `hubAssertionOk: true` | `main.ts` probe |
| CLI no-op year | 1460 steps, hash `284b22173a04…`, NAV 24,825,861 cents | `bun run farmbench run --seed 1` |
| CLI scripted year | exit 1, `Canonical JSON does not allow values of type undefined` | `bun run farmbench run --driver scripted_farm_year --seed 1` |

## What works

- The no-op/dispatcher year is real and bounded: 1460 phases (365 × 4), matching `DAYS_PER_CROP_YEAR` × `PHASES.length` (`lat.md/core-primitives.md#Calendar`).
- With no fractional-quantity mutation, accumulated arithmetic stays whole: every inventory quantity and `valueCents`, plus `cashCents`/`debtCents`/`operatingLineCents`, is a safe integer at the end, and `assertStateInvariants` passes.
- Money folds use `assertSafeInteger` in the ledger and financial-report paths (stage 5), so long-run cent sums fail loudly on overflow.
- The season is deterministic: the CLI no-op run reports a stable terminal hash for seed 1.

## What is broken or missing for an AI agent

- **The clean season never exercises the persona's conversion/fractional-quantity actions.** The dispatcher loop only called `end_phase`/`end_day`; no buy/sell/convert tool was invoked inside it. The "no fractional lots" result therefore proves the *clock and settlement* are clean, not that a season of conversions is clean.
- **One fractional sale is enough to break the season.** `frac-sell.ts` shows that a single `sell_spot qty=1.5` produces a safe-integer cash posting but a fractional lot, and the very next `end_phase` throws an uncaught `TypeError` (F1). A persona selling "1.5 t converted to kg" hits this on day 1, not after long accumulation.
- **The scripted reference driver cannot currently produce 365-day evidence.** The seed-1 scripted run exits 1 with `Canonical JSON does not allow values of type undefined`; source mtimes show `crop-completion.ts` was edited concurrently during this audit, so the failure may be transient, but it currently blocks regeneration of `docs/reference/scripted-year-baseline.json` (`lat.md/runner-scripts.md#Scripted farm driver`).
- There is no instrument that records "number of fractional-quantity events avoided" or conversion inputs over a season, so the invariant's long-run coverage is not observable from the run output — only from a final-state scan.

## Fix

1. After fixing F1/F4/F5, add a seed-1 season probe that issues fractional-looking conversion/sale calls (`sell_spot` with 1.5, t→kg/cwt→kg conversions) inside the 1460-tick loop and asserts every lot quantity and money field is a non-negative safe integer after each commit.
2. Emit a compact `safeIntegerAudit: { fractionalLots, negativeLots, unsafeMoney, conversionCalls }` field in the run result or observation so long-season accumulation is directly observable through the public tool surface.
3. Stabilize the scripted driver (or confirm the transient edit) and re-run `bun run reference:year` / `bun run reference:check` so the 365-day reference is reproducible evidence again.

## Evidence citations

`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `src/farmbench/engine/clock.ts#PHASES`; `src/farmbench/engine/state/invariants.ts#assertNonNegative:853-979`; `src/farmbench/engine/facade.ts#endPhase:281`; probes `main.ts` (`season`), `frac-sell.ts`; CLI commands `farmbench run --seed 1`, `farmbench run --driver scripted_farm_year --seed 1`.
