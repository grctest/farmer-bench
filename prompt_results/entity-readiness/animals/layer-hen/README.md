# Laying hen (`layer`) entity-readiness audit

Prompt: `prompts/plan-prompt/animals-01-layer-hen.md`
Re-derived source-first on 2026-12-28 against the current tree. No fixed-seed
runtime probe was executed (no explicit operator authorization); every claim is
`source-verified` unless labelled otherwise.

## Post-implementation verdict (2026-12-30)

**Fully functional for every flagged finding.** All open findings L-F1 through
L-F9 are now implemented and verified with targeted tests:

- L-F1/L-F5: severity-1 poultry HPAI zeroes egg accrual, applies the calibrated
  acute mortality surge, auto-depopulates the flock with 50% indemnity posted
  once, writes off book value and records the farm-level control zone.
- L-F2: buying a layer or broiler auto-seeds `poultryCycle` (restocks extend the
  laying batch) so the life cycle, photoperiod, age curve and molt are live from
  acquisition.
- L-F3: `layerFeedIndex` is realized on the nightly feed expense (the reserve
  stays at book value), so seasonal feed-cost drift occurs without a feed call.
- L-F4: `poultryFlockObservation.daysToMolt` publishes the true remaining-lay
  horizon and only offers `manage_poultry action=molt` at the threshold.
- L-F6: `callVetLivestock` is re-exported from the husbandry registry (`call_vet`).
- L-F7: `get_herd_status` publishes the advisory `survivorProjection` backed by
  `survivorsAfterDays` (`advisoryOnly: true`).
- L-F8: the observation `dailyOutput` row uses the persisted poultry-cycle lay
  factor (`dailyOutputBasis: 'poultry-cycle'`) when a cycle exists.
- L-F9: the 1.12 range egg premium and free-range grade require a bound range
  facility or paddock; an unsited `housing: 'range'` flag prices as confinement.

Evidence: targeted tests in `tests/unit/entity-readiness/animals-layer-hen.test.ts`
(new L-F sections), `tests/unit/entity-readiness/animals-broiler-consequences.test.ts`
(updated F-05 natural-HPAI tick contract), `tests/unit/engine/poultry.test.ts`,
`tests/observation-alerts.test.ts`, `tests/helper-wiring.test.ts`,
`tests/unit/animal-fixes-high.test.ts`, `tests/unit/egg-sales-readiness-v2.test.ts`
and `tests/unit/r45b-agent3-egg-projection.test.ts`. See
[findings-and-fixes.md](findings-and-fixes.md) for the per-finding status,
changed symbols and command results. One pre-existing unrelated failure remains
in LH-05 (`cullQuoteForHerd` vs takeover sale price after a welfare multiplier),
not introduced by this work.

## Reference run used for arithmetic

- Seed: `farmbench` (default), ruleset `realism_v1`, opening scenario default
  365-day season, horizon 365 days / 1,460 ticks.
- Flock: one `layer` herd of 60 head (`starter_head`), housed `coop + range`,
  fed `layer-ration`, lifecycle registered (`manage_poultry action=register`).

## Audit verdict (pre-implementation, 2026-12-28)

**Partially functional** — the laying-hen loop is broadly present and wired end
to end in source (catalog → acquisition → housing/premium → ration → weather →
health/HPAI → life cycle → chores → eggs/grade → cull/spent hen → manure →
mortality → score/NAV), with specific, live defects open. A source-only audit
cannot claim the dispatcher path succeeds.

- **Technical support: Partially functional** (source-verified). 40/40 prompt
  source anchors resolve (one definition-site drift, L-F6); 17/17 `lat.md`
  references resolve. Open findings below (1 High, 4 Medium, 4 Low).
- **Economic viability: Not verified.** No fixed-seed 365-day run was executed
  in this pass. Generic reference profitability (`EGG_CENTS_PER_DOZEN` = 320,
  `purchase_price_cents_per_head` = 350, spent hen = 150) is catalog data, not a
  flock-profit proof.

## Stage verdicts

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 01 | Identity, catalog, acquisition | Fully functional (source) | [stage-01](stage-01-identity-acquisition.md) |
| 02 | Housing and siting | Partially functional | [stage-02](stage-02-housing-siting.md) |
| 03 | Ration and nutrition | Partially functional | [stage-03](stage-03-ration-nutrition.md) |
| 04 | Weather and thermal | Fully functional (source) | [stage-04](stage-04-weather-thermal.md) |
| 05 | Health and biosecurity | Partially functional | [stage-05](stage-05-health-biosecurity.md) |
| 06 | Breeding and lifecycle | Partially functional | [stage-06](stage-06-breeding-lifecycle.md) |
| 07 | Daily management chores | Fully functional (source) | [stage-07](stage-07-daily-chores.md) |
| 08 | Products and grading | Fully functional (source) | [stage-08](stage-08-products-grading.md) |
| 09 | Sell or cull, price by quality | Fully functional (source) | [stage-09](stage-09-sell-cull.md) |
| 10 | Byproducts and manure | Fully functional (source) | [stage-10](stage-10-manure.md) |
| 11 | Death, disposal, disease failure | Partially functional | [stage-11](stage-11-death-disposal.md) |
| 12 | Profit, invariants, repeatability | Partially functional | [stage-12](stage-12-profit-invariants.md) |

Post-implementation note: the gaps behind stages 02, 03, 05, 06, 11 and 12
(L-F1–L-F9) are implemented and verified; the per-stage verdict column above is
the original pre-implementation audit record.

## Findings at a glance

| Id | Severity | Summary |
|---|---|---|
| L-F1 | High | HPAI natural draw does not zero lay or auto-depopulate; flock keeps laying while infected until operator action |
| L-F2 | Medium | `poultryCycle` is an opt-in seam; a bought layer never enters the photoperiod/molt/age curve without `manage_poultry action=register` |
| L-F3 | Medium | `layerFeedIndex` seasonality is charged only on the `manage_livestock action=feed` cost path, not in the nightly tick |
| L-F4 | Medium | `poultryFlockObservation.daysToMolt` reports `0` for any laying flock and the enabling action is always `molt`, conflating "laying" with "molt due" |
| L-F5 | Medium | `advanceHerdDisease` reset of humid/heat exposure and no explicit HPAI mortality surge (severity 1 only feeds generic penalty) |
| L-F6 | Low | Prompt anchor drift: `callVetLivestock` is defined in `engine/livestock/call-vet.ts`, not exported from `registry-livestock-husbandry.ts` |
| L-F7 | Low | `survivorsAfterDays` has no live caller outside `cohortSurvivorProjection` (re-exported only); advisory |
| L-F8 | Low | `dailyOutput` observation row is catalogue-derived (`dailyOutputBasis: 'catalogue-reference'`), not persisted tick output |
| L-F9 | Low | `housing: 'range'` on a herd with no bound paddock/siting still earns the 1.12 egg premium |

Exact fixes and regression scenarios are in [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md) — anchor, file and reference verification matrix.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios.
- [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md)
- [stage-02-housing-siting.md](stage-02-housing-siting.md)
- [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md)
- [stage-04-weather-thermal.md](stage-04-weather-thermal.md)
- [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md)
- [stage-06-breeding-lifecycle.md](stage-06-breeding-lifecycle.md)
- [stage-07-daily-chores.md](stage-07-daily-chores.md)
- [stage-08-products-grading.md](stage-08-products-grading.md)
- [stage-09-sell-cull.md](stage-09-sell-cull.md)
- [stage-10-manure.md](stage-10-manure.md)
- [stage-11-death-disposal.md](stage-11-death-disposal.md)
- [stage-12-profit-invariants.md](stage-12-profit-invariants.md)

## Method

- Evidence classes: `source-verified` (current file/symbol read), `committed-artifact`
  (none newly relied on), `runtime-probed` (none), `historical` (prior reports only
  used for finding ids; not for status).
- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
  `availableToolsForState` → `invokeTool` → handler → engine mutation →
  scheduler/Night → observation → ledger/scoring → invariants.
- `prior/` and `probes/` were left untouched.
