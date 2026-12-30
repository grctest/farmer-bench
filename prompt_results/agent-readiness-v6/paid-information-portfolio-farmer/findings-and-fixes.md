# Findings and fixes

**Audit header:** seed `farmer-bench-110-audit` (declared, not executed) ·
ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks ·
source-only audit, no dispatcher probe. Every finding is **source-verified** in
the current checkout; regression scenarios are proposed test designs, not
executed tests.

| ID | Severity | Stage | Summary |
| --- | --- | --- | --- |
| F110-01 / INF-01 | **High** | 2, 4, 5 | Purchased fidelity and trial inference have no state-priced decision bridge beyond a capped generic advice rail. |
| F110-04 | **High** | 4 | The state-bound strip-trial variety recommendation is unreachable for 1–2 year trials (the default is 2), so it can never be set there. |
| F110-05 | **Low** | 3 | Submitted forecasts are free and scored only in a read-only calibration report; no handler consumes them. |
| F110-03 | **Low** | 1 | `get_sensors` describes "current observation-noise multiplier by focus" but returns no such field. |
| INF-02 | **Low** | 4 | Identical strip trials can be started repeatedly. |

Counts: 0 Critical, 2 High, 0 Medium, 3 Low.

## Resolved / not re-reported as open (current source check)

- **F110-02 (NAV residual keyed by sensor kind) — resolved.** `computeNav` →
  `sensorCapitalCents` (`src/farmbench/engine/scoring.ts:389-409`) now keys the
  catalogue lookup on `sensor.sensorId` (with `sensorResidualCents` only as a
  fallback), so every installed sensor reconciles at its own catalogue cost and
  the forced-liquidation `sensors` haircut is 0.5.
- **Single catalog-priced purchase surface — verified.** `buy_sensor` and
  `subscribe` live in one `infoEconomyToolEntries` view, charge catalogue
  `costCents`, cannot be caller-priced, and bind a unique state id
  (`info-economy.ts:271-666`).
- **Strip-trial CI and Night settlement — present.** `settleStripTrialsNight`
  writes `settledResults`, calls `stripTrialVarietyDecision`, and mirrors
  `varietyId` when a high-confidence CI excludes zero
  (`src/farmbench/engine/strip-trials.ts:288-404`). It is not a *consumer* of
  that value, which is why F110-01/F110-04 remain open.

---

## F110-01 / INF-01 — High: purchased fidelity has no state-priced decision bridge

**Where (current symbol owners):**

- `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier`
- `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier`
- `src/farmbench/engine/info-network.ts#adviceQualityMultiplier`
- `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`
- `src/farmbench/engine/strip-trials.ts#stripTrialVarietyDecision`
- `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`

**Evidence (source-verified):** the multipliers do flow into views:
`sensorNoiseMultiplier` / `subscriptionNoiseMultiplier` /
`adviceQualityMultiplier` compose into `get_advice`'s `fidelityMultiplier`
(`info-advice.ts:577-607`) and the scouting/strip-trial noise
(`info-economy.ts:760,1063-1072`). The advice observation can move
`sell_spot` (`markets-tool-sell-spot.ts:702-720`) and basis/HTA contracts
(`market-advice.ts:710-719`) inside `ADVICE_SALE_PRICE_CAP_BPS = 100`, and a
storm/frost signal gates a work order (`registry-work-orders.ts:1019-1145`).
But those are generic paid-advice rails: they do not consume the portfolio's
expected return, do not pick sale timing or sold share, and do not choose a
variety or input rate. `get_value_of_information` says "This is descriptive
only" (`info-value.ts:80-90`), and no planting/input handler reads
`state.stripTrials` (the only readers are `get_value_of_information` and the
invariant checker). Therefore the trial CI and recommendation remain a readout,
and the paid-information portfolio cannot be shown to repay its cost.

**Exact fix:**

1. `src/farmbench/tools/registry-work-order-planting.ts` — add optional
   `useTrialRecommendation: boolean` to `createPlantingWorkOrder` and
   `#createZonedPlantingWorkOrder`; when true, look up the latest
   `state.stripTrials` row with `status === 'complete'`, matching field and
   crop, and use `varietyId` only when its CI excludes zero. Echo the caller
   `variety` in `ignoredArgs`; if no usable trial exists, return
   `{ code: 'NO_TRIAL_RECOMMENDATION', data: { enablingTool: 'get_trial_results' } }`.
2. `src/farmbench/tools/registry/info-value.ts#get_value_of_information` — add a
   `decision` block that computes an expected-return delta from the
   noise-tightened band against the engine quote and names the concrete
   consumers (`sell_spot` with `signalRef`, planting with
   `useTrialRecommendation`); keep the readout itself `settlementInput: false`.
3. `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` —
   when a fresh, crop-matched price signal's `observation.value` exceeds the
   engine quote outside the published cap band, return an actionable
   `sell_now` hint carrying `signalRef` and a bounded `saleSharePct` applied to
   the sold quantity, so the tightened signal changes when/how much is sold,
   not only the unit price.

**Positive regression scenario:** install `market_terminal` and `market_news`,
buy a `get_advice` price read from `market_analyst`, advance to the signal's
`dueAt`, then call `sell_spot` with the delivered `signalRef`. Assert the
settled price differs from a no-signal baseline only inside the bounded
multiplier, `get_value_of_information` reports the same delta, and a completed
high-confidence strip trial followed by
`createPlantingWorkOrder(useTrialRecommendation: true)` plants the recommended
variety.

**Negative regression scenario:** a stale or wrong-crop `signalRef` returns
`STALE_ADVICE`/`ADVICE_SUBJECT_MISMATCH` and the sale price is byte-identical
to baseline; with no completed high-confidence trial,
`useTrialRecommendation: true` returns `NO_TRIAL_RECOMMENDATION` and the
explicit caller variety plants unchanged; with no sensors/subscriptions the VOI
delta is zero.

---

## F110-04 — High: strip-trial recommendation is unreachable for 1–2 year trials

**Where:** `src/farmbench/engine/strip-trials.ts#stripTrialEstimate` and
`#stripTrialVarietyDecision`; `src/farmbench/tools/registry/info-economy.ts#run_strip_trial`
(defaults `durationYears` to 2 at `:1005-1006`).

**Evidence (source-verified):** `stripTrialVarietyDecision` returns `null`
unless `estimate.confidence === 'high'` (`strip-trials.ts:249-275`), and
`stripTrialEstimate` sets `confidence: 'high'` only when
`results.length >= 3 && standardError < |mean| * 0.5`
(`strip-trials.ts:227-234`). `run_strip_trial` accepts
`durationYears` 1–3 (`STRIP_TRIAL_MIN_YEARS`/`MAX_YEARS`). Therefore a
1-year or 2-year trial can never produce `recommendedVarietyId` or a mirrored
`state.stripTrials[].varietyId`, even when its 80% CI excludes zero. The
default call (2 years) is in this unreachable band, so the "state-bound variety
decision" wire is dead for the default trial design.

**Exact fix:** in `stripTrialVarietyDecision`, accept `confidence === 'high'`
or accept a *completed* trial whose `completedYears === durationYears` and
whose `confidence80` excludes zero, using the CI as the decision authority
(`results.length >= 2`, or a per-duration threshold). Alternatively lower the
`results.length >= 3` gate in `stripTrialEstimate` to
`results.length >= trial.durationYears` when `durationYears <= 2`. Update the
trial tool description if the policy stays stricter (state why 1–2 year trials
cannot conclude).

**Positive regression scenario:** start a 2-year trial whose simulated CI
excludes zero; after year 2 settlement, `state.stripTrials[].varietyId` holds
the winning variety and `get_trial_results` reports a usable recommendation.

**Negative regression scenario:** a 2-year trial whose CI straddles zero
writes no `varietyId`; a 3-year trial keeps the existing high-confidence rule;
no recommendation is set before the duration horizon is reached.

---

## F110-05 — Low: forecasts are free and never consumed

**Where:** `src/farmbench/tools/registry/info-economy.ts#submit_forecast`,
`:1272-1425`.

**Evidence (source-verified):** the handler never calls `payCash` or
`addOwnerHours`; it appends to `info.forecastSubmissions` and scores via
`forecastCalibrationReport` (`src/farmbench/engine/marketing-plan.ts:466-556`).
No handler consumes `forecastSubmissions`, `state.forecasts` or the calibration
report to change a plan, input or sale; the description itself says forecasts
"never change farm physics". The persona can therefore submit forecasts for
free without any economic consequence.

**Exact fix:** either expose a concrete consumer (e.g. let
`record_marketing_plan` seed `targetPriceCentsPerUnit` from the latest
calibrated price forecast and let `sell_spot` clamp to that band), or charge a
small analysis fee and state explicitly that the loop is a scoring drill only.

**Positive regression scenario:** a calibrated price forecast seeds the next
marketing plan's target and changes a sale only inside a published band, with
one ledger post.

**Negative regression scenario:** with no submitted forecast, the marketing
plan target is unchanged; a forecast whose MAE is not better than the default
does not change the target.

---

## F110-03 — Low: `get_sensors` advertises but omits per-focus noise multipliers

**Where:** `src/farmbench/tools/registry/info-economy.ts#get_sensors`
(`:430-468`).

**Evidence (source-verified):** the description promises "the current
observation-noise multiplier by focus" (`:435`), but `data` contains only
`sensors`, `expired`, `catalogue`, `catalogAuthority`, `residualBySensorId`
(`:453-466`). An agent cannot see the effective noise reduction it paid for
without recomputing `scoutingSensorMultiplier` / `weatherSensorMultiplier` /
`marketSensorMultiplier`.

**Exact fix:** add `noiseByFocus` computed with
`scoutingSensorMultiplier` for each focus (pest/weed/nutrient/moisture/stand),
plus `weatherSensorMultiplier` and `marketSensorMultiplier`, evaluated at the
current `infoDate`.

**Positive regression scenario:** after installing an on-farm weather station,
`get_sensors` reports `moisture < 1` and `weather < 1`.

**Negative regression scenario:** with no sensors every reported multiplier is
1, and expired sensors contribute nothing.

---

## INF-02 — Low: identical strip trials can be started repeatedly

**Where:** `src/farmbench/tools/registry/info-economy.ts#run_strip_trial`
(`:1053-1076`); no `duplicateActiveStripTrial` in
`src/farmbench/engine/strip-trials.ts`.

**Evidence (source-verified):** after the `MAX_STRIP_TRIALS = 12` check the
handler calls `createStripTrialRecord` directly; two identical calls (same
field, crop, variety pair, replicates, duration) both post
`payCash(trial.costCents, 'Strip trial setup: <field>')` and append distinct
`TRIAL-<year>-<day>-<n>` records. `settleStripTrialsNight` then settles each
record, allowing repeated payment for one conclusion and conflicting CI rows.
`rg 'DUPLICATE_TRIAL|duplicateActiveStripTrial' src/farmbench` returns no
matches. The sensor path already shows the correct pattern via
`duplicateActiveSensor` and `hasActiveSubscription`.

**Exact fix:** add
`src/farmbench/engine/strip-trials.ts#duplicateActiveStripTrial(trials, fieldId, cropId, varietyA, varietyB, current)`
mirroring `duplicateActiveSensor`, considering only trials still running or
with fewer than `durationYears` settled years so a completed trial can be
replicated in a later year. Call it in `run_strip_trial.invoke` before
`createStripTrialRecord` and return
`{ code: 'DUPLICATE_TRIAL', data: { existingTrialId, fieldId, cropId, varietyA, varietyB, enablingTool: 'get_trial_results' } }`
with unchanged state. Register the code in the engine/tool result-code
taxonomy.

**Positive regression scenario:** start a 2-replicate, 1-year corn A/B trial on
field F1; a second identical call returns `DUPLICATE_TRIAL`, cash and ledger
unchanged, and only one `TRIAL-*` record exists.

**Negative regression scenario:** with no existing trials the first call
succeeds and posts exactly one expense; a different variety pair, a different
field, or the same design after the first trial is `complete` in a later year
succeeds; two trials for different crops on the same field are both allowed.

