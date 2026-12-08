# Verification - paid weather service

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`: `paid_weather_service` row (0.82 accuracy, 0.01 bias, 2,000c, 0-day lag, 0 owner-hours, sellsRecommendation false) at `:125-134`.
- The information network applies accuracy/bias to advice and exposes the source through the info tools (`lat.md/information-programs.md` design; `src/farmbench/tools/registry/info-advice.ts`).

## Not verified

- The exact multiplier chain constants (`sensorMultiplier x subscriptionMultiplier x ...`) were not re-read this session.
- Any economic outcome (no probe).

## Enhancement pass

Re-verified against current source; no runtime probe. Fixed setup if runtime were probed: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days; runtime was not re-probed.

- Re-verified: the multiplier chain is exactly `sensorMultiplier * subscriptionMultiplier * adviceQualityMultiplier(source.id) * adjustedRiskRate(1, knowledgeFlags)` (`info-advice.ts:558-567`), with `weatherSensorMultiplier` for weather topics (`:543-548`) and `adviceSubscriptionMultiplier` reading the `weather_premium` subscription (`info-subscriptions.ts:252-287`). The previous "not re-read" item is now closed.
- Re-verified: `ADVICE_FRESHNESS_DAYS = 3` (`info-advice.ts:71`, applied at `:399-400`, `:612`, `:764`) and identical source/topic reads on one day are deduped before charging (`:472-486`).
- Re-verified: the 2,000c fee posts once through `postLedgerEntry` to `professional_fees` (`:626-645`), and `weather_premium` waives it (`info-subscriptions.ts:172-182`).
- Re-verified: the paid weather row has no conflict and all advice purchases are standing-neutral (`standingEffect: 'none'`, `info-advice.ts:744`), matching the free alternatives having no paid-service reputation bonus.
- Corrected: stage 7 - only storm (delivered signal) and frost (advice read) reach a decision gate; heat remains advisory-only (NEW-01).
- Queries used: grep `paid_weather_service`, `ADVICE_FRESHNESS_DAYS|sensorMultiplier|subscriptionMultiplier|adviceQualityMultiplier|adjustedRiskRate`, `adviceRequestKey|requestKey`, `name: 'get_advice'`; reads of `engine/info-network.ts` (1-80, 80-210, 470-550), `tools/registry/info-advice.ts` (1-120, 120-330, 330-450, 450-505, 500-680, 680-804), `engine/info-subscriptions.ts` (1-120, 150-287), `engine/market-advice.ts` (120-210, 210-330, 330-490), `tools/registry-work-orders.ts:500-739` and `lat.md/information-programs.md`.
- Evidence classes: every enhancement claim is source-verified; none is runtime-probed.
