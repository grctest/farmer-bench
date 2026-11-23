# Stage 2 — Age proxy

`machineAgeYears` is a real, documented helper — it derives whole years from engine hours at 1000 h/year — but it is **not** a display or NAV helper. It has exactly one caller in the entire tree, the auction gross calculator, and no tool surfaces its result. The age proxy therefore exists only as a factor in a settlement path, not as an observable decision input.

## What works

- Definition: `machineAgeYears(engineHours: number | null)` returns `Math.floor(engineHours / 1000)` (null → 0) with finite/non-negative validation (`src/farmbench/engine/machinery.ts:901-907`). [[lat.md/machinery-labor#Acquisition and auctions]]
- It is called for real: `auctionRealisedGrossCents` computes `ageFactor = max(AUCTION_MIN_AGE_FACTOR, 1 − machineAgeYears(engineHours) × AUCTION_AGE_DEPRECIATION_PER_YEAR)` at `src/farmbench/engine/machinery.ts:957-960`, inside a function invoked by `settle_machine_auction` (`:157-165` in `src/farmbench/tools/registry/machinery-auction.ts`). The RNG identity is the registered `machinery.auction` stream (`src/farmbench/core/rng.ts:61`; `machinery.ts:961-967`).
- Hours genuinely accrue: `applyMachineWear` adds `hours` to `engineHours` on every active work tick (`src/farmbench/engine/machinery.ts:154-155`; `src/farmbench/engine/machinery-system.ts:139-147,226`). [[lat.md/machinery-labor#Machinery wear]]
- Used purchases start with a 2000-hour reading (`src/farmbench/tools/registry/machinery.ts:401`), so the proxy yields age 2 at purchase and a bounded 0.92 age factor before any wear.

## What is broken or missing for an AI agent

- **Single caller, no observer.** Grep across `src/` and `tests/` finds `machineAgeYears` only at its definition (`machinery.ts:901`) and its internal use (`:959`); there is no tool, observation field, notice or test that reports an age in years. The agent cannot plan around the proxy; it can only discover the hammer price after settling an auction.
- **The proxy is coarse and may not move within one year.** A used machine needs 1000 more logged hours to go from age 2 to age 3; the committed reference artifact reports no engine-hour totals, so whether any fixed-seed 365-day year crosses that boundary is unverified. Age depreciation is a constant 4%/year with a 0.4 floor (`machinery.ts:892,894`), described in-doc as "provisional, pending M9 review" (`:891`).
- **`src/farmbench/engine/validity.ts` does not exist** (the file whose suspected gating is named in the audit prompt). The only validity modules are publication evidence (`src/farmbench/public/validity.ts:1-2` → `src/farmbench/public/ops-validity.ts:1-46`; [[lat.md/validity#Publication gates]]). No validity gate flags a stale/uncalibrated machine age; the age term is neither gated nor calibrated by [[lat.md/validity#Calibration and performance]] bands.
- `machineAgeYears` is absent from the direct `sell_machine` quote (`src/farmbench/tools/registry/machinery.ts:499-501`), so "hours proxy for age" does not reach the most obvious resale action.

## How to fix

- Publish the proxy: add `estimatedAgeYears` and `ageFactorCents` to `get_machinery_status` data (`registry/machinery.ts:209-252`) and to `buildObservation.infrastructure.machines` (`observe.ts:695-703,1054-1063`), calling `machineAgeYears(machine.engineHours)` directly.
- Add a seeded assertion that a used machine (2000 h) actually crosses a 1000-hour boundary under the scripted driver, or lower the age scale to one that moves within a 365-day horizon; publish the hours in the reference artifact.
- Either create a real engine-level valuation-validity seam (with a band for provisional age depreciation) or stop naming `src/farmbench/engine/validity.ts` in design docs/prompts so auditors are not pointed at a nonexistent gate.

## Evidence

Source-verified full-tree caller traces: `machinery.ts:891-907,957-967`; `machinery-auction.ts:157-165`; `machinery-system.ts:139-147,226`; `registry/machinery.ts:401,499-501`; `rng.ts:61`; `public/validity.ts:1-2`; `public/ops-validity.ts:1-46`. Single seed-1 probe succeeded but was a no-op loop (1460 steps) and observed no machine state. [[lat.md/machinery-labor#Acquisition and auctions]] [[lat.md/validity#Publication gates]]
