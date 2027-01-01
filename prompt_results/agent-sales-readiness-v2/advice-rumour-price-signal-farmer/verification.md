# Verification

Re-derived on 2026-12-28 from the current tree. Evidence classes: `source-verified`, `runtime-probed`.

## Source anchors

Every anchor cited by section 4 of the prompt resolves in the current tree and has a live caller (or an explicit deprecation note).

| File#symbol | Occurrences in file | Live caller chain |
|---|---|---|
| `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` | 2 | `adviceSource`, `get_advice`, `observe.ts#buildObservation` |
| `src/farmbench/engine/info-network.ts#adviceObservation` | 3 | `get_advice`, `market-advice.ts#advanceAdviceNight` |
| `src/farmbench/engine/info-network.ts#RUMOUR_RELIABILITY` | 3 | `rumourReliability` → `rumourItem` / `seededPriceRumourClaim` |
| `src/farmbench/engine/info-network.ts#seededBriefingRumours` | 3 | `observe.ts` (`get_observation`) |
| `src/farmbench/engine/info-network.ts#rumourReliability` | 3 | `rumourItem`, `seededPriceRumourClaim` |
| `src/farmbench/engine/info-network.ts#adviceBiasScore` | 2 | `adviceQualityMultiplier`, `observe.ts#buildObservation` |
| `src/farmbench/engine/info-network.ts#adviceConflictDiscount` | 2 | `adviceQualityMultiplier` |
| `src/farmbench/engine/info-network.ts#adviceQualityMultiplier` | 1 | `info-advice.ts#get_advice`, `observe.ts`, `quote.ts` |
| `src/farmbench/engine/info-network.ts#rumourTruthRate` | 1 | **Deprecated alias, zero live callers** — recorded as F5 |
| `src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS` | 10 | `get_advice`, `sell_spot`, `advanceAdviceNight` |
| `src/farmbench/engine/market-advice.ts#adviceSaleDecision` | 2 | `info-advice.ts#get_advice`, `sell_spot`, `registry-work-orders.ts` |
| `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier` | 1 | `markets-tool-sell-spot.ts#sellSpotToolEntries` |
| `src/farmbench/engine/market-advice.ts#advanceAdviceNight` | 1 | `finance-system.ts` (always-run `finance` system) |
| `src/farmbench/engine/observe.ts#buildObservation` | 8 | `get_observation` handler |
| `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` | 1 | `tools/registry.ts` (spread + provider-visible list) |
| `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` | 1 | `tools/registry.ts` (spread + provider-visible list) |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` | 1 | `tools/registry/markets.ts` → `tools/registry.ts` |

Additional files checked: `src/farmbench/tools/input-schema-fallbacks.ts` (present; `signalRef` is exposed on the `sell_spot` schema), `src/farmbench/engine/observe-views-slices.ts` (`SALES_SLICE_CHAR_BUDGET`, `SALES_SLICE_PRUNE_ORDER`, `SALES_SLICE_FLOOR`), `src/farmbench/engine/info-subscriptions.ts` (`advisedVisitCostCents`, `advisedLagDays`).

## lat.md references

| Doc | Check |
|---|---|
| `lat.md/information-programs.md` | Read (Advice and rumours, Sensors and subscriptions, Information dating, Programs, Insurance, Professional consultations) |
| `lat.md/events-markets.md` | Read (Markets and prices, Contracts and futures, Events, Supply shocks, Market report rhythm) |
| `lat.md/community-welfare.md` | Read (Community standing, Cooperatives, Counterparty reputation, Animal care, Owner work capacity) |
| `lat.md/tools.md`, `lat.md/tool-catalog.md`, `lat.md/marketing-channels.md`, `lat.md/tool-plumbing.md`, `lat.md/state-model.md`, `lat.md/providers.md` | Read for the agent tool surface and observation shape |

No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` files were read. No `src/`, test, catalog, config or `lat.md/` file was modified.

## Fixed-seed dispatcher probes (seed 1)

All probe scripts live in `probes/` and were run from the repository root with:

```
bun prompt_results/agent-sales-readiness-v2/advice-rumour-price-signal-farmer/probes/<probe>.ts
```

| Probe | Observed summary | Output |
|---|---|---|
| `probe-orientation.ts` | `get_advice` free guide returns 8 sources (accuracy 0.55–0.9, bias 0.01–0.2, lag 0–3); `get_value_of_information` reachable; `get_observation` returns 7 rumour bands; price read costs 50,000 c, lag 1, due day 2, provisional; duplicate read refused; unknown source refused; no subscriptions yet `coveredBySubscription: true` for free sources | `probe-orientation.seed1.out` |
| `probe-rumour-and-delivery.ts` | Fresh observation has no `info` slice; after read `info.adviceSources` has 8 rows and `pendingAdvice` has the signal; day-3 observation has `pendingAdvice: []`; rumour briefing byte-identical across two reads | `probe-rumour-and-delivery.seed1.out` |
| `probe-observation-surface.ts` | Delivered signal exists in state (`adviceSignalView`) but `get_observation.sales` has no `marketing` slice; unbounded slice has marketing and totals 13,087 chars vs 900 budget | `probe-observation-surface.seed1.out` |
| `probe-signal-to-sale.ts` | Signal delivered day 2 night (observed day 3); guided vs control sale 455 vs 458 c/bu (multiplier 0.9924, cap 100 bps), cash delta −2,993 c; caller price → `CALLER_PRICING_IGNORED`; unknown signal → `UNKNOWN_ID`; wrong crop → `ADVICE_SUBJECT_MISMATCH`; day-9 sale → `STALE_ADVICE` | `probe-signal-to-sale.seed1.out` |

## Notes

- Dive probes mutate in-memory runs only; nothing persisted.
- Probe scripts that advance the calendar (`advance_one_day` / `end_phase`) take ~18 s per simulated day at default resolution in this environment; the full 365-day season was therefore not executed (see `08-settlement-and-evidence.md`).
- The prior report files in this folder were replaced with this report.

## Post-implementation verification (2026-12-31)

Commands run from `/workspace/farmer-bench` after the F1/F3 fixes.

| Command | Result |
|---|---|
| `bun test tests/unit/agent-sales-readiness-v2-advice-rumour-farmer.test.ts` | **PASS** — 3 pass, 0 fail |
| `bun test tests/market-advice-settlement.test.ts` | **PASS** — 9 pass, 0 fail |
| `bun test tests/unit/entity-readiness/subscription-timeliness-farmer.test.ts` | **PASS** — 5 pass, 0 fail |
| `bun test tests/unit/backlog-root-r26.test.ts` | **PASS** — 1 pass, 0 fail |
| `bun test tests/unit/observation-completeness-sales.test.ts tests/unit/backlog-root-r26.test.ts` | 9 pass, 1 fail — the failure is the pre-existing unrelated herd test `herds publish tank temperature, fly risk and reserve cover days` (`RangeError: NAV bucket livestock must be a safe integer` at `scoring.ts:1254`). All sales-observation tests passed. |
| `bunx biome check src/farmbench/engine/observe-views-slices.ts src/farmbench/engine/observe.ts src/farmbench/engine/observe-alerts.ts tests/unit/agent-sales-readiness-v2-advice-rumour-farmer.test.ts` | Warnings only (pre-existing in `observe-alerts.ts`); the new test file was formatted with `bunx biome check --write` and the touched slices file is clean. |
| `timeout 180 bun prompt_results/.../probes/probe-observation-surface.ts` | **PASS** — `marketingPresent: true`, `salesKeys` includes `marketing`, `adviceSignal.signalRef: signal:advice:market_analyst:price:0:1:corn`, `enablingTool: sell_spot` |
| `timeout 180 bun prompt_results/.../probes/probe-delivery-visibility.ts` | **PASS** — fresh `info.adviceSources` has 8 rows; after delivery `info.deliveredSignals` names the signal with `enablingTool: sell_spot`, `marketing.adviceSignal` has the same `signalRef`, and `alerts` includes `advice:signal_ready:<signalRef>` |
| `bun /tmp/measure-day.ts` (one `advance_one_day`) | `{"advanceOneDayMs":17804}` — supports the Blocked status for F6 |
| `timeout 120 bun run types` | Timed out (SIGTERM at 120 s) on the full-repo `tsc --noEmit`; no scoped type error was reported by the runnable tests. |
| `rg -n "rumourTruthRate" src/ lat.md/` | Live call site in `src/farmbench/engine/info-network.ts` (`seededPriceRumourClaim`) and current `lat.md/information-programs.md` description; F5 resolved |
