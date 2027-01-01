# 02 Scouting

## Scope

Does `scout_wildlife` exist once, accept field aliases, charge the standard scouting fee, return a bounded noisy per-species observation, bound retained history, and create the optional wildlife seam?

## Stage verdict

**Partially functional (source-verified)** — exposed, reachable and executed; the fee, noise band and record cap are live and the seam is created by a paid visit. Defects: it charges no owner hours (unlike `scout_field`), advertises `noise_multiplier` that it hard-codes to 1, and a scouting visit alone activates hidden-pressure damage without a control (M-62-1).

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `wildlifeToolEntries` order 91.1, domain `field_work`, phase `M/A/E`; provider schema generated from `fallbackArgKeysFor` (60 props incl. `field_id`, `noise_multiplier`, `dry_run`), `additionalProperties: false`; dispatch schema also admits `fieldId`. |
| Reachable | Pass | No `available` predicate; usable at opening state (day 1, morning) on a planted field; cash gate returns `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'`. |
| Executed | Pass | Dispatcher → handler → `recordWildlifeObservation` → `postLedgerEntry`; synchronous. |
| Effective | Pass | Records a noisy per-species reading on the field seam; `wildlifeFieldFactor` then reads hidden pressure from that seam. |
| Observable and recoverable | Pass with friction | Result returns `values`, `costCents`, `seamActive`, `damageModelActivated`; a bare field returns `NO_WILDLIFE_OBSERVATION` with `enablingTool: 'plant_field'` and charges nothing. No owner-hour cost is charged (VP-62-4). |
| Settled and durable | Pass | Ledger balanced, `finance.cashCents` re-derived from the ledger; observation persists and is bounded by 12 records / 30-day prune. |
| Repeatable and economical | Source-only | Same-day re-scout returns identical values (deterministic day/field draw) and charges again; no fixed-seed run executed. |

## Evidence matrix

| Element | Public tool / action & schema | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| `scout_wildlife` action | `scout_wildlife` — provider schema `additionalProperties: false`, no `required`; canonical keys include `field_id`, `noise_multiplier`, `dry_run`; dispatch schema admits `fieldId` | `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` order 91.1, domain `field_work`, phase `M/A/E`, unconditional `available` | `scout_wildlife` invoke | `recordWildlifeObservation` creates/extends `field.wildlife.observations`; `postLedgerEntry` debits `crop_protection` / credits `cash` | none — no Night/system pass needed; damage read by agronomy tick | `field.wildlife.observations[]` (`id` `WS-###`, `yearIndex`, `day`, `values`); `assertCropAnimalCareState` caps 12 and requires `0..1` values and day `1..365` (`invariants-extra.ts` line ~618) | returns `values` + `damageModelActivated` | expense `crop_protection`; cash reduced by `scoutingCostCents`; NAV: cash −fee | `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries`, `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` | source-verified |
| Fee | `scout_wildlife` | as above | handler | ledger posting | none | `finance.cashCents` | `costCents` in result | `scoutingCostCents(acres) = 1,500 + ceil(25 × acres)` (40 Acres = 2,500¢) | `src/farmbench/engine/scouting.ts#scoutingCostCents` | source-verified |
| Owner hours | — | — | **not charged** | none | — | none | — | none | comparison `src/farmbench/tools/registry/info-economy.ts#scout_field` charges `scoutingOwnerHours` + `ownerHoursError` | source-verified |
| Noise band | `scout_wildlife` (`noise_multiplier` accepted, ignored) | as above | handler hard-codes `noiseMultiplier = 1` | `wildlifeObservation(..., 1)` | none | observed values only (hidden truth never stored) | noise `(raw − 0.5) × 0.5 × clampedNoise`, clamped 0..1; multiplier clamps 0.5..2 inside `wildlifeObservation`; all-zero truth stays exactly 0 | none | `src/farmbench/engine/wildlife.ts#wildlifeObservation` | source-verified |
| Seam activation | `scout_wildlife` | as above | handler → `recordWildlifeObservation` | writes `field.wildlife = { controls, observations }` whenever the draw is not all-zero | same seam read by agronomy | `WildlifeFieldState` optional seam | result `seamActive` and `damageModelActivated`; description discloses activation | none | `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` | source-verified |
| Zero draw on unseamed field | `scout_wildlife` | as above | handler | none (returns state unchanged, no charge) | — | none | `NO_WILDLIFE_OBSERVATION`, `costCents: 0`, `enablingTool: 'plant_field'` | no ledger entry | `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` | source-verified |
| Record bound | `scout_wildlife` | as above | handler | prune to records ≤30 days old, cap 12 → `RECORD_CAP_EXCEEDED` | none | cap check before append; invariant also caps 12 | code `RECORD_CAP_EXCEEDED` | none | `src/farmbench/engine/wildlife.ts#MAX_WILDLIFE_OBSERVATIONS_PER_FIELD`, `#recordWildlifeObservation` | source-verified |
| RNG isolation | `wildlife` stream | — | `wildlifeObservation` → `wildlifePressure` | none | — | none | drawn from `uniform(seed, 'wildlife', day, rngPhaseCoordinate(year, 'wildlife', 'field', fieldId[, 'scout', fieldId]), index)` | none | `src/farmbench/core/rng.ts#RNG_STREAMS`, `src/farmbench/engine/wildlife.ts#wildlifePressure` | source-verified |

## Trace

1. `scout_wildlife` looks up the field by `fieldId`/`field_id`; unknown id → `UNKNOWN_FIELD` (no state change).
2. `costCents = scoutingCostCents(field.acres)`; insufficient cash → `INSUFFICIENT_FUNDS` with the enabling tool hint and no mutation.
3. `values = wildlifeObservation(field, state.clock, seed, 1)` draws per-species hidden pressure on the `wildlife` stream, multiplies by the triangular seasonal band `max(0, 1 − |day − peakDay| / spreadDays)` and a bounded ±25% noise; a host-less crop or out-of-window species is exactly 0.
4. `recordWildlifeObservation` prunes records older than 30 days, enforces the 12-record cap, refuses unknown species keys with `UNKNOWN_PRODUCT`, and appends `WS-###` while creating the optional wildlife seam. An all-zero draw on a seam-less field returns `recorded: false` and charges nothing.
5. On success the handler posts a balanced ledger entry (`crop_protection` debit / `cash` credit) and re-derives `finance.cashCents` from the ledger.
6. Response returns `fieldId`, `costCents`, `values`, `seamActive`, `damageModelActivated`, and echoes `ignoredArgs: ['noiseMultiplier']` when the numeric alias was supplied (via `normalizeToolArgKeys`, which does mirror the numeric `noise_multiplier`).
7. Differences from `scout_field`: no `scoutingOwnerHours` charge and no sensor/subscription noise multiplier; the fee schedule is shared.

## Findings linked

- M-62-1 (Medium): a paid visit creates the seam and activates hidden-pressure damage with no control installed.
- VP-62-4 (Low): no owner hours charged; advertised `noise_multiplier` has no effect.

## Status

- Evidence class: `source-verified`; no runtime probe.
- Outcome: scouting works, with two contract drifts.

## Implementation update (2026-12-31)

M-62-1 and VP-62-4 are implemented and verified. `scout_wildlife` charges `scoutingOwnerHours` through the daily owner-hour ceiling (`NO_OPERATOR` when exceeded), echoes `ignoredArgs` for both `noiseMultiplier` and `noise_multiplier`, and its description discloses engine-controlled noise. The scouting-only damage activation is now attributable: status and observation reads publish per-species `damageShare` and the settled `fieldDamageFactor` while a stale sighting still nulls advisory pressure. Regression: `bun test tests/unit/agent-readiness-v6-vertebrate-pest-farmer.test.ts -t "M-62-1"` and `-t "VP-62-4"` pass.
