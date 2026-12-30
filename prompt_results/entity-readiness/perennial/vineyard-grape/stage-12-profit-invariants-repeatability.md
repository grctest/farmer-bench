# Stage 12 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year for `grape` through establishment, annual
prune/thin, any bearing harvest and sale, NAV and removal, then repeat into a
second year to prove age, history and block structure persist and
`assertStateInvariants` holds. Report technical support and economic viability
separately; never infer profitability from one seed.

## Fixed frame (recorded for this audit, not executed)

| Knob | Value |
|---|---|
| Seed | `scenario-crops-only` |
| Opening scenario | `crops-only-year` (`scenario-library.ts:79`), two empty fields, `days: 365` |
| Ruleset | default realism; difficulty `standard`; no perturbation |
| Horizon | 365 days (year 0 only); comparison horizon 1095 days (years 0–2) |
| Block | `grape`, `open_center`, `acres: 1`, `cropLoadPct: 70` |

## Technical support — yes, source-verified

- Establishment, prune, thin, remove, NAV, alerts and observations are all
  reachable in year 0 and mutate persisted state once each (stages 2, 3, 4, 9, 10).
- The bearing/gate machinery is present and correct (stages 5-8), but for
  `grape` requires a 3-crop-year horizon to exercise.
- `assertStateInvariants` validates every block (`invariants-extra.ts:582-600`)
  and does so on each tick via the runner invariant pass; a malformed block
  throws a `TypeError`. No invariant asserts the block ↔ structure pairing
  (F-2), so a missing structure survives a tick and fails `removeBlock` with
  `UNKNOWN_STRUCTURE` (safe, not a crash).
- No runtime probe was performed, so no claim of runtime success is made.

## Year-by-year state projection (source-verified)

| Year (yearIndex) | Age | Harvest gate | Care | NAV structure | Yield history |
|---|---|---|---|---|---|
| 0 | 1 | `NOT_BEARING` | prune (345/60 wrap), thin (110-170) | 2,200,000¢ → wear | `[]` (or advisory-only) |
| 1 | 2 | `NOT_BEARING` | annual prune + thin | worn basis | `[]` |
| 2 | 3 | harvest allowed, 1/yr | annual prune + thin | worn basis | one score per year, bounded 4 |

Persistence across the year boundary is carried by
`PerennialBlockState.establishedYearIndex/establishedDay/yieldHistory` and
`FieldState.lastPerennialHarvestYearIndex/lastPerennialRemovalYearIndex`; a
re-established block cannot carry its harvest guard back into the same year
(`establishBlock` 418-424; `harvestBlock` 979-981).

## Economic viability — separate, and not established by one seed

- Per-acre numbers from the profile (source-verified):
  - establishment 2,200,000 ¢; annual prune 28,000 ¢; annual thin 26,000 ¢;
  - bearing-year gross 8,000 lb × 80 ¢ = 640,000 ¢ (before care costs and grade,
    which at a 0.89–0.92 factor and US No. 1 give roughly 570k–590k ¢);
  - payback ≈ `ceil(2,200,000 / 640,000) = 4` bearing years; net of 54,000 ¢/yr
    care ≈ 3.75 bearing years.
- Inside the scored 365-day horizon (year 0) the block returns **0** and costs
  establishment + care; it is a capital/NAV play, not a diversification bet.
- No seed is used to claim profitability; reference profitability from another
  entity or year is not evidence for this block.

## Invariants and repeatability checks

| Check | Result | Evidence class |
|---|---|---|
| Block invariant bounds (cropId, trainingSystem, day 1..365, cropLoadPct 0..100, history ≤ 4, scores 0..1) | pass | source-verified (`invariants-extra.ts:582-600`) |
| Structures list unique ids / conditions invalidity? | pass | source-verified (`invariants-extra.ts` structure ids, `invariants.ts:869,924`) |
| Block ↔ `PERENNIAL-<fieldId>` structure pairing | **not asserted** (F-2) | source-verified |
| Harvest guard survives block removal/re-establish | pass | source-verified (`FieldState.lastPerennialHarvestYearIndex`) |
| Removal-year re-establish guard | pass | source-verified (`FieldState.lastPerennialRemovalYearIndex`) |
| History trim keeps newest real record (skipped first) | pass | source-verified (`boundedYieldHistory` 890-923) |
| Second season (year 1) reads the same block state | pass | source-verified (year fields persist; no reset path) |
| Terminal state reachable without harness fault | not probed | source-verified only (rejections return states, invariants throw on malformed blocks) |

## Complete trace

| Layer | Trace |
|---|---|
| Public tool/action + schema | The whole nine-tool surface (`perennialBlockToolEntries`); the repeatability leg reads through `get_perennial_status`, `get_field_status`/observation and `get_perennial_profiles`. |
| Registration | `tools/registry.ts:160`; one entry each, no duplicates (verified). |
| Availability predicate | `M/A/E` phase tools + `*` reads; no state predicate; owner-hour cap. |
| Handler | `tools/registry/perennial-blocks.ts` handlers → engine mutations listed in stages 2, 4, 3, 7, 8, 9, 10. |
| Engine mutation | `perennial-blocks.ts` mutators; all rejections return the untouched state; persistence carried in `PerennialBlockState` and `FieldState^*YearIndex` guards. |
| Scheduler / Night | `agronomy.ts:1402` (`winterInjuryStampedField`) and `agronomy.ts:1880` (`perennialBlockFactor`) run at Night; `finance/structure-wear-night.ts` runs every 30 days; no automatic block mutation resets age/history. |
| Persisted state + invariants | `invariants-extra.ts:582-600` block bounds; structure ids unique (`invariants-extra.ts:231-236`); no block↔structure pairing assertion (F-2). |
| Observation / alert | `perennialBlockView` + `perennialBlockAlerts` + `perennialPaybackAlerts` describe the block every tick; `buildObservation` includes them. |
| Ledger / NAV settlement | Establishment/practice posts once; NAV keeps the structure at `fullResaleValueCents` minus the condition write-down (= the salvage recorded on removal). |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`, `#perennialBlockView`, `#perennialBlockAlerts`; `src/farmbench/engine/scoring.ts#computeNav`; `src/farmbench/engine/state/invariants-extra.ts`. |
| Evidence class | source-verified |

## Verdict

**Partially functional** overall (technical support complete and source-verified;
economic viability cannot be demonstrated inside a 365-day run and no runtime
probe was executed).

Findings: F-2 (block↔structure invariant), F-4 (return-type drift) are the only
remaining open items from this pass; F-1, F-3, F-5, F-6 and F-7 are localized
gaps.
