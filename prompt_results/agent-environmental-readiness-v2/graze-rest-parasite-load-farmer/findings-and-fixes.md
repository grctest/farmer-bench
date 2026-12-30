# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/environmental-prompts/76-graze-rest-parasite-load-farmer.md`.
Evidence classes: `source-verified` and `runtime-probed` (fixed seed 1; outputs
in `probes/`). Findings are ranked by severity.

## Positive baseline (no longer findings)

The previously-flagged dead seam is **fixed**: `parasiteLoadForHerd` turns the
persisted paddock load into `intakeFactor` / `healthPenaltyPerDay` /
`fecTargetEpg`, and `livestock-tick.ts` consumes all of them into health,
realized loss, mortality and NAV. Nightly rest decay and the clean floor are
also live (`probe-health-reach.seed1.out`, `probe-decay.seed1.out`).

## Finding 1 — High: rotation/grazing refusals surface as `HARNESS_ERROR`

- **Where:** `src/farmbench/engine/grazing.ts#GRAZING_ERRORS`
  (`PASTURE_REST_REQUIRED`, `WATER_FROZEN`), returned by
  `#checkRotation`/`#rotationGate`; consumed by
  `src/farmbench/tools/registry/housing.ts` (`invokeGrazePaddock`,
  `invokeCheckRotation`, `invokeRotatePasture`) and the allowlist in
  `src/farmbench/tools/tool-codes.ts`.
- **What:** the two grazing codes are not in the registered result-code list
  (only `FENCE_DOWN` is). The dispatcher turns an unknown code into a
  `HARNESS_ERROR` with `harness: true`, which is a harness/benchmark fault, not
  a normal refusal.
- **Evidence:** `probe-accumulation.seed1.out#grazeAfterRotate` and
  `probe-orientation.seed1.out` show
  `{"code":"HARNESS_ERROR","message":"tool graze_paddock returned unregistered result code PASTURE_REST_REQUIRED","harness":true}`;
  a clean `check_rotation` call on a fresh paddock returns `OK` with
  `canRotate: true`.
- **Fix:** add `'PASTURE_REST_REQUIRED'` and `'WATER_FROZEN'` (plus the other
  `GRAZING_ERRORS` keys) to the engine-helper block of
  `src/farmbench/tools/tool-codes.ts` (e.g. next to `'FENCE_DOWN'`, ~line 515).
  Add a unit test asserting `canonicalToolCode` keeps them unchanged.

## Finding 2 — High: `graze_paddock` is unusable on the paddock the herd stands in after a rotation

- **Where:** `src/farmbench/tools/registry/housing.ts#invokeGrazePaddock`
  (its `checkRotation(grazingPaddockFor(paddock), { tMinC })` call,
  ~line 880) plus `grazing.ts#rotationGate`.
- **What:** `rotationGate` is the gate for recalling a herd *onto a waiting
  paddock* (it requires `restDays >= 21`). `graze_paddock` reuses it on the
  **occupied** paddock, whose `restDays` is 0 by construction (every grazing
  bout and every occupied night resets it). So after `rotate_pasture` lands a
  herd, the only legal grazing call — `graze_paddock` for 1–7 days — is always
  refused for 21 days. The whole 7-day bout lever is unreachable via the
  documented rotation.
- **Evidence:** `probe-accumulation.seed1.out#grazeAfterRotate` (after
  `rotate_pasture` + `advance_one_day`, `graze_paddock` is refused). The only
  reachable 7-day bout in the probe is `move_herd` → `graze_paddock`
  (`probe-accumulation.seed1.out#afterGraze` → `0.35`).
- **Fix:** in `invokeGrazePaddock` use `rotationGate` ONLY for the fence and
  water legs (a herd already in the paddock is not re-entering it), e.g. build
  a gate with `restDays: PADDOCK_REST_DAYS_REQUIRED` or split
  `rotationGate` into `restGate` (entry) and `paddockWaterFenceGate` (stay).
  Alternatively, keep the rest check only in `rotate_pasture`/`check_rotation`.
  Add a regression test for the rotate → next-day graze flow.

## Finding 3 — Medium: `rotate_pasture` gifts 7 rest days and 7 decay days on vacate

- **Where:** `src/farmbench/tools/registry/housing.ts#restHousingPaddock`
  (`days: 7` passed to `grazing.ts#restPaddockGrowth`), called from
  `#invokeRotatePasture`.
- **What:** leaving a paddock immediately adds 7 to `restDays` and multiplies
  the load by `0.95^7` in the same call, while `advancePaddocksNight` then adds
  one more rest day each night. One real day of rest books 8 days of rest and
  decay; three daily rotations can clear the 21-day gate in 3 days.
- **Evidence:** `probe-decay.seed1.out#vacatedInstantly` → `P1Load: 0.244`,
  `P1Rest: 7` (expected 7-day decay `0.244418`); then day-2 night gives
  `restDays: 8`, `load: 0.2318`.
- **Fix:** call `restHousingPaddock(paddock, clockDay, 1)` with `days: 1`
  (or drop the call and let `advancePaddocksNight` own the rest). If the
  intended rest is "days since the herd left", store a vacated-day stamp and
  let the nightly clock advance it, rather than mutating `restDays` by 7.

## Finding 4 — Medium: load gain uses planned animal-days, not actual intake

- **Where:** `src/farmbench/engine/grazing.ts#grazePaddock` line 312
  (`PARASITE_GAIN_PER_GRAZE_DAY * demand.days`).
- **What:** the parasite gain is independent of how much grass was actually
  eaten. A near-bare paddock (or an oversized herd) still adds the full
  `0.05 × days`, so the lens can be gamed by requesting `days: 7` on an empty
  paddock; conversely, a small take on a lush paddock adds the same load as a
  full one.
- **Evidence:** `probe-accumulation.seed1.out` — `intakeKg 48.56` vs
  `demandKg 1238.09` (`overgrazed: true`, `forageKgHa: 0`) still yields
  `parasiteLoad: 0.35` (`gainTiedToPlannedDays: true`).
- **Fix:** scale the gain by the realised take, e.g.
  `gain = PARASITE_GAIN_PER_GRAZE_DAY * days * (intakeKg / max(1, demandKg))`
  (or by `eatenKgHa` / a published intake fraction), and add a test where a
  bare paddock adds ~0 and a full take adds the full band.

## Finding 5 — Medium: FEC ignores the paddock and drench cannot clear the pasture

- **Where:** `src/farmbench/tools/livestock/registry-livestock-parasites.ts`
  `action === 'fec_test'` (burden from
  `draw * 1500 * (1 - healthPct/200)`), `action === 'drench'`
  (`drenchEfficacy` only changes the herd), and `parasiteLoadForHerd`'s
  `fecTargetEpg` in `livestock-husbandry.ts:993`.
- **What:** the tick notice advertises `FEC target ~525 epg, then
  manage_livestock action=drench`, but (a) the `fec_test` draw never reads the
  paddock `parasiteLoad`, and (b) `drench` never writes the paddock load, so a
  correct FEC-targeted drench cannot lower the pasture burden or the readout's
  `daysToClean`. An agent following the advice sees no change in the readout.
- **Evidence:** `probe-profit.seed1.out` — day-30 drench leaves
  `paddockLoadBefore/After` identical (`P-1:0.232…`); day-1 FEC returned `75`
  while the paddock load was `0.35`; `probe-health-reach.seed1.out` shows the
  notice's `fecTargetEpg 525` at load 0.35.
- **Fix:** derive the FEC draw from the herd's paddock load
  (`state.paddocks` lookup via `parasiteLoadForHerd`, e.g.
  `burden = round(load * 1500 * jitter)`) so FEC tracks the pasture; and on a
  successful drench, reduce the paddock load by `efficacy` (or a published
  drench pasture-clear fraction) through a writer owned by `grazing.ts`.

## Finding 6 — Medium: days-grazed is not exposed

- **Where:** `src/farmbench/engine/observe-views.ts#PaddockCleanReadout` /
  `#paddockCleanReadout`; `src/farmbench/engine/state/herd-state.ts#lastGrazeDay`
  (never serialized to any readout).
- **What:** the stage-1 prompt asks specifically for days grazed, and the
  persisted `lastGrazeDay` / `lastGrazeYearIndex` are never published by
  `get_observation`, `get_herd_status`, `get_field_status` or `check_rotation`.
- **Evidence:** `probe-orientation.seed1.out` — `hasDaysGrazedField: false`,
  `herdView.lastGrazeDay: null`, `get_herd_status` has no parasite read.
- **Fix:** add `lastGrazeDay`/`lastGrazeYearIndex` (or a computed
  `daysSinceGraze`) to the `graze` row and to `herdView`/`get_herd_status`.
  Add these fields to the readout `keys` and pin them in the
  `p2-environmental-observability` test.

## Finding 7 — Low: readout only via `get_observation`; enablingTool mis-targeted

- **Where:** `src/farmbench/tools/registry/observability.ts#derivedForField`
  (returns only the five field-scoped readouts, not `graze`);
  `paddockCleanReadout`'s `enablingTool: 'manage_livestock action=drench'`.
- **What:** `get_field_status` (the documented readout entry) does not publish
  the graze slice; the agent must call `get_observation` and reach into
  `infrastructure.derived.graze`. The `enablingTool` on the graze row points at
  `drench`, which cannot clear the paddock (Finding 5), instead of the rest
  action or `get_observation`.
- **Evidence:** `probe-orientation.seed1.out` — `fieldStatusPublishesGraze: false`;
  `herdStatusPublishesParasite: false`.
- **Fix:** include `graze` in `derivedForField` (or add a paddock-scoped
  readout to `get_field_status`), and set `enablingTool` on the graze row to
  the rest tool (`rotate_pasture`/`check_rotation`) for non-clean paddocks.

## Finding 8 — Low: the smart-pasture alert threshold is high for a rotation

- **Where:** `src/farmbench/engine/livestock-tick.ts` line 967
  (`night && parasite.load >= 0.3`) and `observe-alerts.ts`
  (`PADDOCK_PARASITE_LOAD` mapping at ~line 5701).
- **What:** with the 7-day bout adding `0.35`, a well-managed paddock that then
  rests 21 days returns at `0.35 * 0.95^21 ≈ 0.12`; alert only fires while the
  load is ≥0.3. A rotationally grazed farm can therefore never see a parasite
  alert, so the only cue is the explicit `get_observation` read.
- **Fix:** alert on a load threshold coupled to the readout band (e.g.
  `parasiteBand === 'high'` or `load >= 0.2`), or publish a rotation advisory
  from `check_rotation` when a paddock is re-entered with load > floor.

## Finding 9 — Low: no paired grazing lens in the environmental counterfactuals

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES`
  (only `structure_condition`, `soil_fertility`, `compaction_stone`,
  `standing`, `honey_grade`).
- **What:** the commentary in the prompt notes there is no paired grazing lens;
  the environmental counterfactual set has no paddock-rest/parasite arm, so the
  care-vs-control NAV evidence for this lens is not generated by the standard
  evaluator.
- **Fix:** add a `paddock_parasite` lens with careful arm = rest/decay (load →
  floor) and control arm = occupied load, priced through `computeNav`'s
  `environmentalQuality`/`livestock` buckets.

## Finding 10 — Low: condition score is not touched by one parasite night

- **Where:** `src/farmbench/engine/livestock-tick.ts#adjustedHealthPct`
  (health) vs `#herdSufficiency` condition path.
- **What:** a single 0.8-load night changed health (`100 → 99.76`) and realized
  loss (`2000c`) but left `conditionScore: 5`; the cost has to accrue over many
  nights to reach condition. That is not a bug, but the "condition" leg of the
  prompt's health-reach test is only visible over a season (Stage 5 shows
  condition `2.74` vs `1`).
- **Fix:** no code change needed; document the timescale on the readout
  (`healthPenaltyPerDay` is nightly now; condition is a multi-week accrual).

## Scope notes

- No source, catalog, configuration, test or `lat.md` file was modified by this
  audit.
- The `src/` remediation symbols named in the prompt
  (`HERD_MOVEMENT_CAP`, `DISPOSAL_COMPOUND_DEADLINE_DAYS`,
  `WELFARE_MINIMUM_STANDARD`) all resolve; they are not on this lens's hot path.
- Farmer home life and succession planning were not audited (out of scope).

## Implementation status

Implemented on 2026-12-30. Targeted regression suite:
`tests/unit/environmental-graze-rest-regressions.test.ts` (8 tests, 33
assertions, all pass), plus updated expectations in
`tests/unit/engine/housing.test.ts` and
`tests/unit/p2-environmental-observability.test.ts`.

| # | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| 1 | High | Implemented and verified | `src/farmbench/tools/tool-codes.ts` (`PASTURE_REST_REQUIRED`, `WATER_FROZEN` in handler allowlist); `src/farmbench/engine/grazing.ts#GRAZING_ERRORS` | `isKnownToolCode`/`canonicalToolCode` keep both codes — `environmental-graze-rest-regressions.test.ts` |
| 2 | High | Implemented and verified | `src/farmbench/engine/grazing.ts#paddockAccessGate`, `#checkPaddockAccess`; `src/farmbench/tools/registry/housing.ts#invokeGrazePaddock` uses the fence/water access gate instead of the entry rest gate | stay-graze (`restDays: 0`) OK and `rotate_pasture` → next-day `graze_paddock` OK — regression test |
| 3 | Medium | Implemented and verified | `src/farmbench/tools/registry/housing.ts#invokeRotatePasture` no longer calls the 7-day rest helper; `advancePaddocksNight` owns vacated rest/decay | vacated paddock stays `restDays: 0`, load `0.4` — regression test + `housing.test.ts` |
| 4 | Medium | Implemented and verified | `src/farmbench/engine/grazing.ts#grazePaddock` scales gain by `intakeKg / demandKg` (`takeShare`) | full take adds `0.35`; bare paddock adds `0` — regression test |
| 5 | Medium | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-parasites.ts` (`fec_test` reads `parasiteLoadForHerd`; `drench` writes pasture load); `src/farmbench/engine/grazing.ts#clearParasiteLoad` | FEC tracks load near 525 epg; rotated 0.95 drench lowers paddock load `0.35 → 0.018` — regression test |
| 6 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts#PaddockCleanReadout` / `#projectHerdBlocks` (`lastGrazeDay`, `lastGrazeYearIndex`, `daysSinceGraze`, parasite band); `src/farmbench/engine/observe.ts#HerdObservation`; `src/farmbench/tools/registry/foundation.ts#herdStatus` (`paddockId`, graze stamps, `parasite` block) | graze row exposes `lastGrazeDay`; `get_herd_status` and herd view expose `parasiteLoad` — regression test |
| 7 | Low | Implemented and verified | `src/farmbench/tools/registry/observability.ts#derivedForField` publishes `graze`; `src/farmbench/engine/observe-views.ts#paddockCleanReadout` sets `enablingTool` to `rotate_pasture` (loaded) / `check_rotation` (clean) | `get_field_status` payload contains `parasiteLoad` — regression test; `p2-environmental-observability.test.ts` updated |
| 8 | Low | Implemented and verified | `src/farmbench/engine/livestock-tick.ts` alert gate uses `parasiteDaysToClean(load) > PADDOCK_REST_DAYS_REQUIRED` (readout `high` band); `src/farmbench/engine/grazing.ts#parasiteDaysToClean` shared with `observe-views.ts` | night tick raises `PADDOCK_PARASITE_LOAD` at load `0.12`, not at `0` — regression test |
| 9 | Low | Implemented and verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES` (`paddock_parasite` careful = floor load + full health/condition, control = load 1 + degraded herd) | `environmentalLensCounterfactual` pass with positive delta — regression test |
| 10 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts` graze `basis` documents nightly health vs multi-week condition; `lat.md/livestock-systems.md#Housing and grazing` updated for the new gates, rest ownership, gain scaling and drench/FEC pasture writes | basis string asserted — regression test |

### Validation commands

- `bun test tests/unit/environmental-graze-rest-regressions.test.ts` — 8 pass / 0 fail.
- `bun test tests/unit/engine/housing.test.ts` — 9 pass / 0 fail.
- `bun test tests/unit/p2-environmental-observability.test.ts` — 9 pass / 1 pre-existing unrelated failure (`publishes vernalization hours and shortfall from stand state`, `field.cropStand.qualityHistory` undefined in the synthetic stand; outside this lens and untouched).
- `bunx biome check --diagnostic-level=error` on all 13 touched files — 0 errors.
