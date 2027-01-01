# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/`
tree. No runtime probe was run. Evidence class: `source-verified` and
`committed-artifact` (tests read only).

## Prompt-cited source anchors

| Anchor | File | Symbol | Exported | Callers/uses |
|---|---|---|---|---|
| `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` | yes | yes | yes | registry, observe, info-economy, tests |
| `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` | yes | yes | yes | `registry.ts` (ordered tools, information domain) |
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | yes | yes | yes | scenario, standing readers — no analyst key |
| `src/farmbench/engine/negotiation.ts#counterpartyKind` | yes | yes | yes | negotiation engine — no analyst branch |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | validity, capability checks |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | observation builder |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | dispatcher / session |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | info-advice fee posting and all settlements |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | results/attempt scoring |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | `runTick`, persisted reads |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | `reputationBand` |
| `src/farmbench/engine/market-system.ts#depositFuturesMargin` | yes | yes | yes | futures margin authority |
| `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL` | yes | yes | yes | enabling-tool hint |

## Additional symbols traced this pass

| Symbol | File | What was verified |
|---|---|---|
| `adviceSource`, `adviceObservation`, `adviceQualityMultiplier`, `adviceBiasScore`, `adviceConflictDiscount`, `adviceQuestionFit`, `MIN_ADVICE_ERROR_BAND_MULTIPLIER` | `engine/info-network.ts` | accuracy/bias/fidelity math; no truth leak |
| `ADVICE_FRESHNESS_DAYS` | `tools/registry/info-advice.ts` | 3-day read window |
| `ADVICE_SIGNAL_FRESHNESS_DAYS`, `ADVICE_SALE_PRICE_CAP_BPS` | `engine/market-advice.ts` | 3-day signal window, 100 bps cap |
| `addInfoDays`, `compareInfoDates`, `infoNotExpired`, `adviceAlerts`, `activeAdviceReads`, `recordAdviceRead`, `ADVICE_FRESHNESS_WARNING_DAYS` | `engine/info-state.ts` | 365-day wrap, expiry, alerts |
| `adviceRequestKey`, `adviceRequestId`, `makePendingAdviceRequest`, `advanceAdviceNight`, `adviceSaleDecision`, `adviceSalePriceMultiplier`, `adviceBasisLockDecision`, `adviceHtaDecision`, `adviceTopicTruth`, `adviceSignalView`, `chargeAdviceHours`, `adviceOwnerHoursToday`, `resetAdviceVisitsForYear` | `engine/market-advice.ts` | request/idempotency/delivery/consumers |
| `advisedVisitCostCents`, `advisedLagDays`, `adviceSubscriptionMultiplier` | `engine/info-subscriptions.ts` | waiver, lag, fidelity; `market_news` 24,000 ¢ covers analyst |
| `assertAdviceState` | `engine/state/invariants-extra.ts` | keys/pending/signals/counters |
| `assertInfoNetworkExtendedState` | `engine/state/invariants-sensing-marketing-water.ts` | `adviceReads` bounds/dates/unique ids |
| `adviceSignalView` | `engine/observe-views.ts` | observation `marketing.adviceSignal` + `enablingTool` |
| stale signal alert | `engine/observe-alerts.ts` | `advice:stale_signal:*` alert naming `get_advice` |
| `reputationBand`, `reputationReport`, `reputationPriceMultiplier` | `engine/reputation.ts` | buyer-reputation grounding; no analyst counterparty |
| `signForwardContract`, `priceHtaContract` | `engine/marketing-contracts.ts` | basis / HTA settlement from signal |

## Consumer wiring check (topics → settlement)

| Topic | Consumer found | Consumer path |
|---|---|---|
| `price` | yes | `markets-tool-sell-spot.ts` → `adviceSalePriceMultiplier` |
| `basis` | yes | `markets.ts` → `adviceBasisLockDecision` → `basisCentsPerUnit` |
| `hta` | yes | `marketing-contracts.ts` → `adviceHtaDecision` → `priceCentsPerUnit` |
| `options` | no | — |
| `supply_shock` | no | — |
| `buyer_reputation` | no | advisory read only |
| `yield` | no | advisory read only |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/information-programs.md#Advice and rumours` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/providers.md` | yes |
| `lat.md/enterprise-economics.md#Options and negotiation` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/tools.md` | yes |

## Committed artifacts read (not executed)

- `tests/unit/entity-readiness/contractors-market-analyst.test.ts` — MA-01..MA-09 regressions.
- `src/farmbench/validity/calibration.ts` — `market-analyst-accuracy` (0.60), `market-analyst-bias` (0.10).

## Summary

- Source anchors checked: 13; missing: 0.
- Additional symbols traced: 27; missing: 0.
- Consumer topics wired: 3 of 7 (`price`, `basis`, `hta`).
- Runtime probes: 0 (not authorized); no `runtime-probed` claim in this report.


---

## Post-remediation verification (2026-12-31)

Re-run against the remediated tree. Original audit tables above are preserved
as audit history; the current state is recorded here.

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-market-analyst.test.ts` | 27 pass, 0 fail (includes new F1–F8 regressions) |
| `bun test tests/market-advice-settlement.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/entity-readiness/contractors-extension-bulletin.test.ts` | 21 pass, 0 fail |
| `bun test tests/unit/entity-readiness/subscription-timeliness-farmer.test.ts` | 5 pass, 0 fail |
| `bun test tests/unit/tools/information-economy.test.ts` | 13 pass, 2 fail (pre-existing unrelated: sensor tMinC p10 and strip trials; subscription and advice tests pass) |
| `bunx biome check <touched files>` | 0 errors, 9 pre-existing warnings |

### Updated consumer wiring (topics → settlement)

| Topic | Consumer found | Consumer path |
|---|---|---|
| `price` | yes | `markets-tool-sell-spot.ts` → `adviceSalePriceMultiplier` |
| `supply_shock` | yes (new) | `markets-tool-sell-spot.ts` → `isPriceDecisionAdviceTopic` → `adviceSalePriceMultiplier` |
| `basis` | yes | `markets.ts` → `adviceBasisLockDecision` (no accuracy shrink) |
| `hta` | yes | `marketing-contracts.ts` → `adviceHtaDecision` |
| `options` | removed | no longer an advice topic; `get_advice` returns `INVALID_TOPIC` |
| `buyer_reputation` | advisory-only (documented, free) | informational; use `get_market_standing` |
| `yield` | advisory-only (free) | informational read, no cash fee |

### Status of the seven findings

- F1: verified `decisionUsableAt === dueAt` is readable on day 2 after the
  finance Night tick.
- F2: basis applied value is the clamped published value (`50` for a 900
  observation), not multiplied by accuracy.
- F3: 25th pending request returns `CAPACITY_EXCEEDED` without eviction or a
  posting.
- F4: `supply_shock` moves `sell_spot`; `buyer_reputation`/`yield` are free
  advisory reads.
- F5: `options` rejected with `INVALID_TOPIC`.
- F6: `market_news` costs 60,000 ¢ (> 50,000 ¢ per-read fee).
- F7: fresh `adviceReadId` returns the retained read; unknown returns
  `UNKNOWN_ID`.
- F8: untyped schema properties removed; `{source: 123}` returns a validation
  issue on `/source`.
