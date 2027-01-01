# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No runtime probe (fixed-seed dispatcher run) was executed. All evidence
in this pass is **source-verified** or **committed-artifact**.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Notes |
|---|---|---|---|---|
| `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` | yes | yes | yes | line 51; `extension_bulletin` line 63 |
| `src/farmbench/engine/info-network.ts#adviceSource` | yes | yes | yes | line 135 |
| `src/farmbench/engine/info-network.ts#adviceObservation` | yes | yes | yes | line 432 |
| `src/farmbench/engine/info-network.ts#adviceQualityMultiplier` | yes | yes | yes | line 549 |
| `src/farmbench/engine/info-network.ts#MIN_ADVICE_ERROR_BAND_MULTIPLIER` | yes | yes | yes | line 405 = 0.15 |
| `src/farmbench/engine/info-network.ts#adviceBiasScore` | yes | yes | yes | line 530 |
| `src/farmbench/engine/info-network.ts#adviceConflictDiscount` | yes | yes | yes | line 538 |
| `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` | yes | yes | yes | line 271; `get_advice` only entry |
| `src/farmbench/engine/market-advice.ts#advanceAdviceNight` | yes | yes | yes | line 394 |
| `src/farmbench/engine/market-advice.ts#adviceSaleDecision` | yes | yes | yes | line 527 |
| `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier` | yes | yes | yes | line 563 |
| `src/farmbench/engine/market-advice.ts#chargeAdviceHours` | yes | yes | yes | line 204 |
| `src/farmbench/engine/market-advice.ts#adviceOwnerHoursToday` | yes | yes | yes | line 197; never reset |
| `src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS` | yes | yes | yes | line 87 = 100 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | line 79; `completedClock` line 96 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | `infoView` line 5632 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | not reached at 0¢ |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | hub |
| `src/farmbench/engine/state/invariants-extra.ts#assertAdviceState` | yes | yes | yes | line 1682 |
| `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier` | yes | yes | yes | sensor-fidelity authority |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | unrelated to advice path |

## Guide-symbol check (prompt-specific helper names)

| Name cited by prompt | Result |
|---|---|
| `advisorAdvice` | present in `src/farmbench/engine/advisories.ts`; used by `get_advice` for the no-source report |
| `adviceObservation` | present (`info-network.ts` line 432) |
| `adviceQualityMultiplier` | present (`info-network.ts` line 549) |
| `rumourItem` | present (`info-network.ts`); not on the extension_bulletin read path |

## Source files cited

- `src/farmbench/engine/info-network.ts` — present
- `src/farmbench/engine/info-state.ts` — present
- `src/farmbench/engine/info-sensors.ts` — present
- `src/farmbench/engine/info-subscriptions.ts` — present
- `src/farmbench/engine/market-advice.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/finance-system.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/tools/registry/info-advice.ts` — present
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` — present
- `src/farmbench/engine/scenario.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | resolved as `tool-plumbing.md` |
| `lat.md/tools.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/information-programs.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |

## End-to-end route trace (extension_bulletin)

| Stage | Public tool / action | Handler | Engine mutation | Persistence / observation | Evidence |
|---|---|---|---|---|---|
| Exposed | `get_advice` | `infoAdviceToolEntries` | — | registry line 145, provider-visible line 223 | source-verified |
| Reachable | `get_advice` (no preconditions) | `availableToolsForState` no predicate | — | phase `*`, domain `observe` | source-verified |
| Zero-fee | `get_advice source=extension_bulletin` | `visitCostCents=0` skips `INSUFFICIENT_FUNDS` | `chargeAdviceHours` +0.25 h | `adviceOwnerHoursToday` | source-verified |
| Generation | `get_advice` | `adviceObservation` + `adviceQualityMultiplier` | — | `AdviceRead` recorded | source-verified |
| Lag staging | `get_advice` (market topic) | `makePendingAdviceRequest` | `pendingAdviceRequests` | `dueAt = D+3`, `signalRef` | source-verified |
| Lag delivery | `advanceAdviceNight` (Night) | `finance-system.ts` line 183 | `deliveredSignals` | `get_advice signalRef` | source-verified |
| Decision use | `sell_spot` / contract rails | `adviceSaleDecision` + `adviceSalePriceMultiplier` | price, ±100 bps cap | `adviceSaleMemo` | source-verified |
| Observation | `buildObservation` | `info` slice | — | `adviceSources`, `adviceReads`, `pendingAdvice`, `enablingTool` | source-verified |
| Invariants | `assertStateInvariants` | `assertAdviceState` | — | caps, dedupe, non-negative counters | source-verified |
| Settlement | — | no ledger posting at 0¢ | none | — | source-verified |

## Runtime status

- Fixed-seed dispatcher probe: **not run**. The prompt allowed a minimal probe
  only with explicit operator authorization; none was given, so no runtime
  behavior is claimed.
- Committed artifact cross-checks read (not executed):
  - `tests/unit/midfixes-contract-advice.test.ts` — zero-cost read on negative
    cash succeeds and charges owner time; paid read refused.
  - `tests/unit/engine/enh-advice-journal-outcomes.test.ts` — `extension_bulletin`
    read rendered in `buildObservation` with confidence and outcome matching.
  - `tests/unit/engine/contractor-transaction-wellbeing-network.test.ts` —
    `adviceSource('extension_bulletin').accuracy > 0.5`.

## Summary

- Anchors checked: 21
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Findings: 2 High, 5 Medium, 5 Low open; 2 resolved (EB-R1, EB-R2)

---

# Post-implementation verification (2026-12-31)

All checks were run from `/workspace/farmer-bench` on the current tree, in
narrow single-file form as required.

## Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-extension-bulletin.test.ts` | PASS — 21 pass, 0 fail, 62 expect() calls |
| `bun test tests/unit/midfixes-contract-advice.test.ts` | PASS — 4 pass, 0 fail |
| `bun test tests/market-advice-settlement.test.ts` | PASS — 9 pass, 0 fail (cap expectation updated to `adviceSalePriceCapBps('paid_weather_service')`) |
| `bun test tests/unit/final-workers-advice.test.ts` | PASS — 7 pass, 0 fail (delivery-day expectations updated for EB-06) |
| `bun test tests/unit/tools/info-observation-honesty.test.ts tests/unit/engine/enh-advice-journal-outcomes.test.ts` | PASS — 9 pass, 0 fail |
| `bun test tests/unit/entity-readiness/contractors-paid-weather-service.test.ts` | PASS — 30 pass, 0 fail |
| `bun test tests/unit/advisor-question-fit.test.ts tests/unit/tools/advisor-standing-weighting.test.ts` | PASS — 7 pass, 0 fail |
| `bun test tests/unit/engine/contractor-transaction-wellbeing-network.test.ts tests/unit/engine/enh-input-market-honesty.test.ts` | 30 pass, 2 fail — both failures are in untouched tools (`manage_sprayer`, amendment tools) and are unrelated to this report |
| `bun test tests/unit/runner/markets-tools.test.ts tests/unit/entity-readiness/subscription-timeliness-farmer.test.ts` | 8 pass, 4 fail — `withDeliveredSignal` expects the opening state to carry `infoNetwork`, which `buildStartingState` never seeded; pre-existing and unrelated |
| `bunx tsc --noEmit -p tsconfig.eb-check.json` (scoped includes: the 7 touched `src/` files + 3 touched tests; temporary config removed after) | PASS — exit 0, no diagnostics |
| `bunx biome check <touched files>` | PASS — exit 0, warnings only |
| `lat check` | 287 pre-existing repo-wide errors; `lat check \| grep -E "extension-bulletin\|information-programs.md\|marketing-channels.md"` returned **no** errors |

## New regression coverage

`tests/unit/entity-readiness/contractors-extension-bulletin.test.ts`

| Finding | Test |
|---|---|
| EB-04 | `EB-04 owner-hour budget resets with the day` (positive + negative) |
| EB-05 | `EB-05 published accuracy bounds realized direction` (0.78, 0.9, low-accuracy) |
| EB-06 | `EB-06 the lag is delivered on its due day` (finance Night close positive + negative) |
| EB-07 | `EB-07 the published lag applies to weather and equipment reads` |
| EB-01 | `EB-01 the price cap scales with the source edge` (positive + forged-cap negative) |
| EB-02 | `EB-02 owner-hour accounting is published` |
| EB-03 | `EB-03 realized outcomes are reconciliable from state` |
| EB-08 | `EB-08 the opening observation publishes advice profiles` |
| EB-09 | pending `signalRef` assertions in the EB-07 test (dueAt/enablingTool positive, bare UNKNOWN_ID negative) |
| EB-10 | `EB-10 the advice source and topic schema keys are typed` (schema + dispatcher VALIDATION_ERROR) |
| EB-11 | `EB-11 noise is day-keyed, not phase-keyed` |
| EB-12 | `EB-04` negative asserts `enablingTool: 'advance_one_day'` |

## Documentation updated

- `lat.md/information-programs.md` — records `adviceDirectionSign` as the
  realized directional rate.
- `lat.md/marketing-channels.md` — records the per-source price cap
  (`adviceSalePriceCapBps`, 100 bps floor / 300 bps ceiling), weather and
  equipment staging, due-day delivery and the daily owner-hour reset.
- `lat.md/tests/unit-entity-readiness.md` — new `contractors-extension-bulletin`
  section for the new test file.

## Golden / reference impact

Not regenerated (out of band, as required). Runs that purchase advice now see
a different noise draw, a sign flip at the published error rate, delivery one
day earlier and a per-source price cap, so any golden/reference artifact
captured from such a run is stale. A no-op run never buys advice and is not
expected to drift.
