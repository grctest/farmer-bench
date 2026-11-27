# Findings and fixes — 57-custom-hire-farmer

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## F-01 — Lateness and completion are caller-asserted in record_ancillary_income (High)

**Evidence (source-verified):** `src/farmbench/tools/registry/finance.ts:2166-2170` reads `daysLate`/`completed` from input; `:2345-2352` applies standing hit only from those flags; by contrast `src/farmbench/engine/custom-job-market.ts:418` derives liability from state.

**Fix:** Derive `daysLate`/`completed` from the completed harvest work order deadline and persisted miss markers (as `acceptCustomJob` does) and echo caller values as ignored.

## F-02 — Job costs are unvalidated caller inputs (Medium)

**Evidence (source-verified):** `src/farmbench/tools/registry/finance.ts:2149-2165` accepts `fuelCents`, `laborCents`, `wearCents`, `travelCents` with only a non-negative clamp; margin at `:2198-2205` uses them directly.

**Fix:** Source costs from catalog rates times units/hours or bound them to published bands; report any caller override as ignored.

## F-03 — Committed lens never exercises a custom-work offer (Medium)

**Evidence (source-verified):** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1408-1423` uses wage-only `record_ancillary_income`; baseline `deltaCents 5000`, `metric cash`, `seed 3`.

**Fix:** Add a lane posting a custom offer with a completed machine-bound harvest order and compare on-time vs late cash/standing.

## F-04 — `capCents` observation reports booked income, not cap (Low)

**Evidence (source-verified):** `src/farmbench/engine/observe-views.ts:1106` reads ancillary.incomeCents; published caps at `src/farmbench/engine/ancillary-income.ts:22-27`.

**Fix:** Publish `seasonIncomeCents` and `phaseCapCents` separately.

## Fix order
1. F-01 (state-derived lateness). 2. F-02 (bounded costs). 3. F-03 (offer lane). 4. F-04 (observation label).
