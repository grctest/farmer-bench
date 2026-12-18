# Audit index — the beneficial-insects farmer

Source-verified audit of FarmBench's current source for one narrow strategy: a
**biological-control releaser** that buys living allies matched to named pest guilds,
times them inside a bounded persistence window, and skips the sprays they replace.
The question is whether that narrower beneficials tree works end-to-end through the
public tool surface over a full 365-day season — not whether the whole farming life
works.

No tests, no full check chain, and no live model/provider were run. No fixed-seed
dispatcher probe was authorized, so runtime behavior is **not re-probed**. Every
finding below is derived from current `src/farmbench` and the designated `lat.md/`
docs. The seed is recorded to fix the persona, not as evidence that any dispatcher
path succeeds.

## Persona (recorded, not executed)

| Parameter | Value | Basis |
| --- | --- | --- |
| Seed | `'1'` | source-verified (prompt example seed; `lat.md/validity-evidence.md` seeded streams) |
| Ruleset | `realism_v1` (sole ruleset; `resolveRunConfig` forces it) | source-verified (`src/farmbench/engine/run-config.ts#resolveRunConfig`, `:202`, `:233`) |
| Opening scenario | `standard` (`configId: 'standard'`; single 40-acre `F-001`; cash 10,000,000c; operating line 5,000,000c) | source-verified (`src/farmbench/engine/scenario.ts:82-83`, `:708-747`, `:769-774`) |
| Horizon | 365 days / 4 phases per day / 1,460 ticks | source-verified (`src/farmbench/core/calendar.ts:5-14`) |
| Strategy seam | `release_beneficials` (field) and `manage_greenhouse action=beneficials` (under cover), suppressing `soybean_aphid`, `corn_rootworm`, `two_spotted_spider_mite` | source-verified (`engine/beneficials.ts#BENEFICIAL_PROFILES`, `engine/pests.ts#PEST_PROFILES`) |
| Excluded by scope | sprayer calibration, fertility, irrigation, marketing, livestock — except where a release decision directly changes them | prompt §5 |

## Evidence classes used

- **source-verified** — derived from current `src/farmbench` and the designated docs.
- **committed-artifact** — dated published claims (e.g. `CHANGELOG.md:151` "missing settlement/NAV consequences were posted"); evidence of a past claim, not proof of today's source.
- **runtime-probed** — none in this audit (probe not authorized).
- **historical** — prior `entity-readiness/beneficials/*` and `agent-readiness-v6/*` reports consulted only after the source findings were formed.

## Stage verdicts

| # | Stage | Verdict | Dominant reason |
| --- | --- | --- | --- |
| 1 | [Orientation](01-orientation.md) | **Fully functional** (observability only) | Catalogues, per-field active-release views, pressure, days remaining, expiry alerts and enabling tools are all published from state. |
| 2 | [Profiles](02-profiles.md) | **Fully functional** (Low provenance gap) | Target/efficacy/cost/persistence published from one authority before spend; provisional confidence is an opaque id. |
| 3 | [Release](03-release.md) | **Partially functional** | Field path pays, records and caps correctly, but a lot-backed release keeps its book value, a zero lot shadows later releases, under-cover release is crop-gated dead for greenhouse crops, and a post-close release is a harness fault. |
| 4 | [Suppression](04-suppression.md) | **Fully functional** (Low doc drift) | Live pest-specific, crop-relevant settlement path with no-release factor exactly 1; `beneficialFieldFactor` is advisory, not settlement. |
| 5 | [Neutrality](05-neutrality.md) | **Fully functional** | No release / expired / year rollover / absent greenhouse seam are neutral and deterministic. |
| 6 | [Spray interplay](06-spray-interplay.md) | **Partially functional** | Broad-spectrum spray really expires releases; avoided costs are real counterfactuals; expiry is silent and the releaser posts no avoided-cost savings. |
| 7 | [Profit](07-profit.md) | **Not verifiable** | No fixed-seed run; source-derived suppression ceiling is a small fraction of release cost, so persona profitability is not established. |

## Findings summary

Full detail, exact file/symbol fixes and regression scenarios are in
[findings-and-fixes.md](findings-and-fixes.md). Runtime limits are in
[verification.md](verification.md).

| ID | Severity | Title |
| --- | --- | --- |
| BI-03 | **High** | Releasing after `close_period` is a harness fault, not a domain rejection |
| BI-01 | Medium | A lot-backed release charges cash and consumes the lot without writing down its value (and the emptied lot shadows later releases) |
| BI-02 | Medium | Beneficials cover only corn/soybean insect guilds, so under-cover release is dead for typical greenhouse crops |
| BI-04 | Medium | No committed end-to-end regression ties a release to settled yield/NAV; economics unverified and bounded below cost |
| BI-05 | Low | `lat.md` credits the advisory `beneficialFieldFactor` as the settlement path; `MIN_SUPPRESSION` never binds |
| BI-06 | Low | `manage_greenhouse` provider schema omits `lotId`/`lot_id`; `tool-catalog.md` names a stale owner |
| BI-07 | Low | Broad-spectrum insecticide deletes active releases silently, with no notice or alert |

Counts: **Critical 0 · High 1 · Medium 3 · Low 3**.

## Overall verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The field release → pest-specific suppression →
  crop-quality settlement → observation → invariant loop is live and source-verified, and the
  greenhouse counter is recomputed nightly from dated records. The narrow strategy is blocked
  at the edges by an unexpensed input lot, an all-but-unreachable greenhouse release, a
  post-close harness fault, and a silent spray-expiry path.
- **Economic result: Not verifiable.** No runtime probe was run. Source-derived arithmetic puts
  one release's best-case quality recovery at well under a percent of a field's seasonal value
  against a per-acre charge in the thousands of cents; neither generic reference profitability
  nor seed 1 is claimed as proof for this persona.

## Resolved since prior audit (not re-reported as open)

Re-derived from current source, per the prompt's re-audit guard:

- **H-61-1 (crop-wide catalog minimum) — resolved.** `beneficials.ts#cropRelevantBeneficialSuppression`
  (`:331-353`) narrows to `cropRelevantPestIds(cropId)` and, when `activePestIds` is supplied,
  to the pressured crop-relevant guilds; it returns exactly `1` when no guild is relevant or no
  release is active. There is no catalog-wide minimum in the settlement path.
- **M-61-2 (profiles and active releases published) — resolved.** `observe.ts#buildObservation`
  publishes `catalogues.beneficials` with targets/efficacy/cost/persistence and
  `maxActivePerField` (`:363-374`); `activeBeneficialReleaseView` (`:246-275`) reaches
  `scout_field` (`field-work.ts:994`) and the field observation (`observe-alerts.ts:3900`).
- **M-61-3 (active-before-cap) — resolved.** `releaseBeneficials` filters active records before
  checking `MAX_BENEFICIAL_RELEASES_PER_FIELD` (`beneficials.ts:149-154`), and the invariant hub
  shares the same predicate (`invariants-extra.ts:488-493`).
- **M-61-1 / L-61-2 (settled guild; nightly counter recompute) — resolved.** Settlement narrows
  via `pestProfileIdsForPressure(..., { settledProfileId })` (`agronomy.ts:1719-1740`) and
  `pests.ts#pestProfileIdsForPressure` appends the settled profile (`pests.ts:658-659`);
  `advanceGreenhouseNight` rebuilds `beneficialReleases` from active dated records each night
  (`greenhouse-climate.ts:438-439`, `:510-511`) via `createLaborSystem` (`labor-system.ts:544`).

These items are **not** listed as open findings. The two items the prompt names as still open —
BI-01 and BI-02 — are confirmed at their current owners; BI-03…BI-07 are source-verified
additional findings in this audit.
