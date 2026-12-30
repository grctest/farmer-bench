# Stage 12 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year for `apple` (establishment, annual
prune/thin, any bearing harvest and sale, NAV, removal), repeat into a second
year to prove age/history/structure persist and `assertStateInvariants` holds,
and report technical support and economic viability separately.

## Recorded probe configuration (not executed)

- seed: `scenario-farm-year`, ruleset `realism_v1`, opening scenario
  `farm-year-1y`, horizon 365 days (1 crop year).
- No fixed-seed dispatcher probe was run (operator authorization absent), so
  the reconciliation below is **source arithmetic**, not a runtime result.

## Technical support (source-verified)

- Establishment, care, harvest, sale, NAV and removal are synchronous state
  machines on persisted `state.fields[].perennialBlock` / `state.structures`;
  all engine reads derive from `state.clock` and the persisted block, so year
  roll-over is handled by `clock.yearIndex` (`core/clock.ts#advancePhase`).
- `assertCropAnimalCareState` (`state/invariants-extra.ts` L582–598) validates
  crop id, training system, day range, load 0–100 and histories ≤4 with
  scores 0–1. `lastPruneSeasonStartYear`, `lastThinYearIndex`, `frostInjuryPct`,
  `diseasePressurePct` are persisted on the block.
- Year-2 repeat is structurally possible: `establishedYearIndex` and
  `yieldHistory` persist, so age increments and the biennial/history logic sees
  prior years; the field-level `lastPerennialHarvestYearIndex` /
  `lastPerennialRemovalYearIndex` guards are year-scoped.
- Source derivation shows a harvest is impossible in one 365-day run
  (first bearing year = year index 3). That is the designed honesty, not a
  technical failure.

## Economic result (source arithmetic, not a runtime verdict)

For a 1-acre `apple` block, `open_center`:

| Item | Amount (¢) | Source |
|---|---|---|
| Establishment | 1,800,000 | profile L123 |
| Structure resale at day 1 | 1,800,000 | L480–488 |
| Prune per season | 24,000 | profile L124 |
| Thin per year | 32,000 | profile L125 |
| First-year care (two dormancy seasons, one thin) | 80,000 | arithmetic from L518–531, L581–589 |
| Monthly wear on structure | ~108,000/yr (6%) | `structure-wear-night.ts` L15–33; 12 × 0.5 / 100 |
| Bearing-year gross per acre | ~800,000–825,000 | 20,000 lb × 45¢ × quality ~0.889–0.917, grade US No. 1 |
| First bearing year | year index 3 | `bearingAgeYears` 4 |
| Payback (gross only) | 2 bearing years | `perennialBlockView` L1586–1591 |

**Within one 365-day run** the block produces no fruit sale; it carries
establishment cost, care cost and monthly wear. If removed at the end of year
1 the salvage is the worn resale (~1,692,000¢ at 94%), so the round-trip is a
capital loss of roughly 108,000¢ of wear plus 80,000¢ of care for one acre
before any opportunity cost. This is a capital/NAV play, and source arithmetic
shows it is not profitable inside the scored horizon for apple.

A single seed is not used to infer profitability; the numbers above are
profile constants, not a seed draw. The first bearing-year noise band
(0.97–1.00) is the only seed-dependent term in the quantity.

## Invariants and repeatability

- `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts` L151,
  L256) includes the block checks; a state produced by the handlers satisfies
  them (bounds and shapes match).
- Removing the block removes the `PERENNIAL-<fieldId>` structure by id and
  records `lastPerennialRemovalYearIndex`; re-establishment is refused within
  the removal year (L419–424).
- All seed-dependent behaviour uses the run seed (`harvestBlock` seed argument
  from the tool context; `perennialBlockFactor` noise).

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Clock rolls year index | `core/clock.ts` L87–110 | source-verified |
| Block invariant bounds | `invariants-extra.ts` L582–598 | source-verified |
| State persists block/structure | `field-state.ts` / `perennial-blocks.ts` mutations | source-verified |
| Establishment/care arithmetic | profile L112–127; L278–289; L518–531 | source-verified |
| No in-horizon harvest | L978–980; L109 | source-verified |
| Structure wear | `structure-wear-night.ts` L15–33 | source-verified |
| Payback figures | L1592–1594, L1660–1667 | source-verified |
| Fixed-seed repeat | not executed | runtime not re-probed |

## Outcome

**Technical support: yes (source-verified).**
**Economic result: not viable within one 365-day run for apple (source
arithmetic); an apple block is a capital/NAV play.**
**Repeatability: source path present; not runtime-probed.**

Evidence class: `source-verified`; no runtime claim.

Key findings: FY-APP-01 (NAV wear), FY-APP-02 (intercrop), FY-APP-03 (schema).

