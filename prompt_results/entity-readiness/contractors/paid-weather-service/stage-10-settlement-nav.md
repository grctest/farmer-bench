# Stage 10: Settlement, ledger and NAV — paid weather service

**Stage verdict: Fully functional.** The visit fee posts once; the separate subscription fee is a distinct prepaid instrument.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Visit posting | `src/farmbench/tools/registry/info-advice.ts:512-531` | source-verified | 2,000¢ debit `professional_fees` / credit `cash` once per deduped read |
| Waiver | `src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents:164-175` | source-verified | active `weather_premium` → 0¢ visit, no ledger entry |
| NAV | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | cash from ledger flows into NAV |

## Complete end-to-end trace

- Mutation: fidelity chain `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate(1, flags)` (`:430-454`) → `adviceObservation` (`:482-487`); fee via `postLedgerEntry` (`:512-531`); cash from `accountBalanceCents(ledger,'cash')` (`:551`); `chargeAdviceHours` (`:545-555`); persisted `AdviceRead` + `adviceRequestKeys`/`pendingAdviceRequests` (`:557-581`).
- Night: `advanceAdviceNight` (`src/farmbench/engine/market-advice.ts:318-397`) resolves due requests into `deliveredSignals`/`lastPriceSignal`, called from `src/farmbench/engine/finance-system.ts:146` inside `runTick` (`src/farmbench/engine/tick.ts:99-104`).
- Dedupe prevents a second charge on the same day/topic.

## Findings at this stage

PW-03 disclosure gap only.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
