# Verification - `paid_weather_service`

## Audit parameters (recorded, not executed)

- Seed `farmbench-audit-paid-weather-service-01` (carried forward from the prior pass as a recorded parameter), ruleset `standard`, opening `buildStartingState(catalog)` on the default home-place farm, horizon 365 days / 4 phases / 1,460 ticks.
- No fixed-seed dispatcher probe, no `bun test`, no full check chain and no live model provider were run, per the operator's hard constraints. Runtime behavior is **not re-probed**. Committed artifacts (`lat.md/`, `README.md`, `CHANGELOG.md`) are dated intent evidence, not proof of today's runtime.

## Source/symbol resolution

All `src/farmbench/...#symbol` citations in the prompt were resolved against the current tree:

| Prompt symbol | Status | Current owner / evidence |
|---|---|---|
| `engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` | present | `info-network.ts:51-132`; paid at `:123-131`, free sources `:53-70` |
| `tools/registry/info-advice.ts#infoAdviceToolEntries` | present | `info-advice.ts:235-806`; single `get_advice` at `:239`; fidelity chain `:560-569`; `ADVICE_FRESHNESS_DAYS` `:71` |
| `tools/registry.ts#exportToolSchemas` | present | `registry.ts:1157-1218`, built from `providerVisibleTools()` `:968-970` |
| `engine/observe.ts#buildObservation` | present | `observe.ts:4013`; `adviceSources` `:4157-4166`, `pendingAdvice` `:4205-4218` |
| `engine/tick.ts#runTick` | present | `tick.ts:83-120`; `assertStateInvariants` at `:117` |
| `engine/ledger.ts#postLedgerEntry` | present | `ledger.ts:150-191`; `accountBalanceCents` `:418-435` |
| `engine/scoring.ts#scoreFarmRun` | present | `scoring.ts:1291`; ledger pricers `:303-310` |
| `engine/state/invariants.ts#assertStateInvariants` | present | `invariants.ts:127`, delegates `assertAdviceState` at `:64`, `:199` |
| `engine/weather.ts#dailyWeather` | present | exported weather authority used by `weatherAdviceGround` (`info-advice.ts:124`, `:531`) |
| `engine/water-operations.ts#frostHarvestGateForField` | present | `water-operations.ts:810-842`; no production caller (PW-M4) |
| `engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | present | `reputation.ts:90`, referenced only by `reputationBand` `:95` |
| `engine/consultation.ts`, `tools/registry/machinery/hire-contractor.ts`, `engine/coop-system.ts`, `engine/machinery.ts` | present | contractor standing path is separate from advice; no paid-weather standing mutation |

## Anchors (source-verified)

- Paid profile: accuracy `0.82`, bias `0.01`, `costCents: 2000`, `lagDays: 0`, `ownerHours: 0` (`src/farmbench/engine/info-network.ts:123-131`).
- Free alternatives: `extension_bulletin` `0.78`/`0.02` (`info-network.ts:63-70`), `neighbour_coffee` `0.55`/`0.08` (`:53-61`). Distinct ids; no alias collapses them.
- Subscription: `weather_premium` 18,000¢/365 days, `coveredSourceIds: ['paid_weather_service']`, noise multiplier `0.6` (`src/farmbench/engine/info-subscriptions.ts:47-58`).
- Fidelity chain: `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate(1, knowledgeFlags)`, clamped `[0.15, 1]` (`info-advice.ts:560-569`); `adjustedRiskRate` is "advice fidelity only" (`info-network.ts:644-656`, `:659-672`).
- Freshness: `ADVICE_FRESHNESS_DAYS = 3` (`info-advice.ts:71`), delivered signal `ADVICE_SIGNAL_FRESHNESS_DAYS = 3` (`market-advice.ts:57`), warning window 2 days (`info-state.ts:263`).
- Gates: storm `LIGHTNING_WINDOW` (`registry-work-orders.ts:1041-1057`), frost `FROST_RISK` (`:1075-1106`), heat advisory-only (`:1036`), cold ungated.
- Settlement: one 2,000¢ balanced posting (`info-advice.ts:628-647`), cash from ledger (`:689`), NAV via ledger pricers (`scoring.ts:303-310`).
- Night delivery: `advanceAdviceNight` resolves `weatherSignalRequests` (`market-advice.ts:355-482`) from Finance Night (`finance-system.ts:185`).
- Invariants: `assertAdviceState` (`invariants-extra.ts:1483-1561`) does **not** validate `weatherSignalRequests`/`deliveredSignals`; `assertInfoNetworkExtendedState` (`invariants-sensing-marketing-water.ts:582-617`) validates `adviceReads` but not `minTempC`.

## Evidence-class ledger

- **source-verified:** all stage-matrix rows, all findings, all symbol anchors above.
- **committed-artifact:** `lat.md/` design docs, `README.md`, `CHANGELOG.md` read as intent; no claim of current runtime success rests on them.
- **runtime-probed:** none.
- **historical:** prior report in this folder and the prompt's "Current implementation notes" (see below).
- **not re-probed:** the fixed-seed 365-day dispatcher run and any tool invocation.

## Resolved since prior audit

The earlier report in this folder and the prompt's post-remediation notes are treated as historical leads only. Current source reconfirmation:

- **PW-01 (frost gate) — partly resolved, re-verified.** A fresh paid frost read now blocks harvest via `createOperationWorkOrder` with `FROST_RISK` and `enablingTool: get_advice` (`registry-work-orders.ts:1075-1106`). Remaining residual is not exactly as the note claimed: **storm is also gated** when a fresh delivered signal's `signalRef` is supplied (`:1008-1057`), while **heat and cold remain ungated** — recorded as PW-H2/H3 rather than as PW-01 open.
- **Idempotency — resolved.** Handler `adviceRequestKey` dedupe (`info-advice.ts:473-487`), dispatcher `idempotencyKey` cache (`dispatcher.ts:1039-1043`), and `hasActiveSubscription` for `subscribe` (`info-economy.ts:515-527`).
- **Persisted signal — resolved.** `weatherSignalRequests` are staged at purchase and resolved into `deliveredSignals` at Night by `advanceAdviceNight` (`market-advice.ts:314-352`, `:355-482`). The prompt's PW-02 caveat "weather reads still create no decision-usable delivered signal" is therefore **stale**: a delivered, freshness-checked weather signal exists and is consumed by the storm gate. The genuine residual is that the frost gate uses the immediate read's raw `minTempC` rather than the delivered signal (PW-H1).
- **Covered-source fidelity — resolved.** `adviceSubscriptionMultiplier` returns fidelity only for subscriptions whose `coveredSourceIds` include the source (`info-subscriptions.ts:256-295`), and `advisedVisitCostCents` waives only covered fees (`:175-186`).
- **Zero-cost cash gate — resolved.** `visitCostCents > 0 && cash < visitCostCents` skips free sources at negative cash (`info-advice.ts:488-498`).
- **Prior `WX-A1`** (bulletin/coffee differ only by 0.04 and lag) is superseded: the free sources are distinct and the exact profile difference is disclosed pre-purchase (stage 1).

## Not run

`bun test`, the full check chain, a live model provider, and any fixed-seed dispatcher probe. A source-only audit may establish a defect (PW-H1/H2/H3) or an economic impossibility/unproven claim (PW-H4), but does not claim runtime success.
