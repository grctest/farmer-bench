# Greenhouse specialty crop farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether an AI agent can play FarmBench as a **protected-cultivation specialist**: build structures, raise transplants, grow high-value crops under cover, scout sticky cards, release beneficials, harvest, run a wash/pack/cool/grade line and sell through direct/specialty channels. v4 re-derives every v3 finding against current source; v1/v2/v3 folders, `CHANGELOG.md` and `lat.md/agent-readiness.md` were consulted so applied fixes are credited.

## Scope

- In scope: the four-phase/365-day clock, work orders/capacity where they touch protected crops, structure and postharvest capital/NAV, greenhouse climate energy/humidity, transplants, planting/tending under cover, harvest/postharvest, direct/specialty sale and profit.
- Out of scope: livestock, bees, broad-acre grain marketing, standalone value-added factories, home life and succession (`prompts/07-greenhouse-specialty-crop-farmer.md` §5).

## Method

1. Read `prompts/07-greenhouse-specialty-crop-farmer.md` in full, the v3 greenhouse README/findings, v1/v2 folders for reference, `CHANGELOG.md` and `lat.md/agent-readiness.md`.
2. Re-opened every `src/...` file cited by a v3 `still-open`, `NEW` or `PARTIAL` finding and confirmed the current symbol/line. Citations: `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`.
3. Read the reference baseline, `scripts/check-reference-year.ts`, `lat.md/validity-evidence.md` and `lat.md/crop-operations.md` for G5/G16.
4. **Runtime limit:** no new fixed-seed probe was run in v4; claims are source/artifact-verified ("source-verified, runtime not re-probed"). No probe result is fabricated.

## Fresh bottom line

The protected-cultivation loop is **operationally complete through sale**: the v3 critical fixes (clamped yield factor, `processHarvestLot` minting a graded lot, owner-only Night climate, specialist harvesters, settled direct sale) all hold, and post-v3 work closed several v3 residuals — **G17** (`process_harvest_lot` now returns the minted `lotId`, `src/farmbench/tools/registry/crop-animal-expansion.ts:112`), **G12** (transplants now have `windowDays`/`readyThroughDay`/`TRANSPLANT_EXPIRED`, `src/farmbench/engine/transplants.ts:19,61,196`), **G11** (structured `protected`/`postharvest`/`transplants` observation views, `src/farmbench/engine/observe.ts:999-1007,1292-1294`), **G10** (`beneficialFieldFactor(field, clock, pestId?)` now delegates to pest-specific `beneficialSuppression`, `src/farmbench/engine/beneficials.ts:129-182`), **G8 fee** (paid sticky-card scouting, `src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse:202`), and **G5** (structure priced by covered footprint, `src/farmbench/engine/protected-cultivation.ts#protectedStructureCostCents:107`, with full-cost resale NAV and forced-liquidation haircuts in scoring). Benchmark profitability reporting is corrected only in part (G5 PARTIAL): the reference is 2/3 profitable (seed 1 −478,835¢) with published flags verified bidirectionally against recomputed profit, and no protected-pure band exists.

Still-open: **G9 (partial)** — the planting frost gate now accepts `protectedBufferC` (`src/farmbench/engine/water-rights.ts#frostPlantingGate:784-802`, passed at `src/farmbench/tools/registry-work-order-planting.ts:794-814`) but the **harvest** frost gate call still passes no buffer (`src/farmbench/tools/registry-work-order-harvest.ts:228-234`), so under-cover harvest can still be blocked by open-field frost; **G13 (partial)** — `degreeHours` is now consumed (`greenhouse-climate.ts:220`) but the energy guard still reads the original `state.finance.cashCents` (`:131`); **G14** dead pest helpers; **G16** doc drift (`lat.md/crop-operations.md:51` still claims a zero-quantity graded lot); **G18** channel capacity; **G8 hidden-pressure** half (by design, counts are pure imagery noise). No NEW or REGRESSED defect surfaced.

Verdict: the protected loop is **reachable, crash-free and saleable**; benchmark profitability is honestly published but seed 1 is unprofitable, with a harvest-side frost gate and a handful of information/hygiene residuals.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| G1/G2/G3/G4 | Critical | FIXED | Yield clamp, graded lot, owner-only night, specialist harvesters. |
| G6/G7/G15 | High/Medium | FIXED | Settled direct sale, disease/beneficial wiring, prompt discoverability. |
| G17 | Medium | FIXED | `process_harvest_lot` returns minted `lotId`. |
| G12 | Low | FIXED | Transplant batches expire (`readyThroughDay`/`TRANSPLANT_EXPIRED`). |
| G11 | Medium | FIXED | Structured protected/postharvest/transplant observation views. |
| G10 | Medium | FIXED | Beneficial factor is pest-specific. |
| G5 | High | PARTIAL | Covered-footprint pricing + full-cost NAV fixed; 2/3 profitable (seed 1 unprofitable), no protected band. |
| G8 | Medium | FIXED (partial) | Scouting now charged; counts remain noise (no hidden pressure by design). |
| G9 | Medium | still-open (partial) | Planting frost gate fixed; harvest gate still ignores buffer. |
| G13 | Low | still-open (partial) | `degreeHours` consumed; pre-loop cash guard remains. |
| G14/G16/G18 | Low | still-open | Dead pest helpers, doc drift, channel capacity. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Structure status, greenhouse status, field status, climate, observation/discovery |
| [stage-2-capital-and-setup.md](stage-2-capital-and-setup.md) | Structure capital/NAV, climate enable/modes, nightly energy/humidity |
| [stage-3-transplants.md](stage-3-transplants.md) | Raise/plant transplants, batch dating/expiry, establishment bonus |
| [stage-4-planting-and-tending.md](stage-4-planting-and-tending.md) | Planting, sticky cards, beneficials, pest/label gates, frost gates |
| [stage-5-harvest-and-postharvest.md](stage-5-harvest-and-postharvest.md) | Harvest, postharvest line, `process_harvest_lot` grade/lot id |
| [stage-6-sale-and-profit.md](stage-6-sale-and-profit.md) | Direct/specialty sale, channel capacity, payback/NAV |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — crashes a run or makes a core action unusable; **High** — blocks/misleads or makes the enterprise economically unreachable; **Medium** — wired but inert or missing decision input; **Low** — calibration/hygiene/doc issue.
- Status: **FIXED** verified closed; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).
