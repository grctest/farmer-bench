# Stage 10: Settlement, ledger and NAV — market analyst

**Stage verdict: Fully functional.** The fee posts once through a balanced ledger entry and survives ticks and the year boundary.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Single posting | `src/farmbench/tools/registry/info-advice.ts:512-531` | source-verified | debit `professional_fees`, credit `cash`, once per deduped read |
| Cash from ledger | `src/farmbench/tools/registry/info-advice.ts:549-552` | source-verified | `accountBalanceCents(ledger,'cash')`, not caller cash |
| NAV/scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun / ledger.ts` | source-verified | the debit reduces cash and therefore NAV |

## Complete end-to-end trace

- Mutation: fidelity chain `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate(1, flags)` (`:430-454`) → `adviceObservation` (`:482-487`); fee via `postLedgerEntry` (`:512-531`); cash from `accountBalanceCents(ledger,'cash')` (`:551`); `chargeAdviceHours` (`:545-555`); persisted `AdviceRead` + `adviceRequestKeys`/`pendingAdviceRequests` (`:557-581`).
- Night: `advanceAdviceNight` (`src/farmbench/engine/market-advice.ts:318-397`) resolves due requests into `deliveredSignals`/`lastPriceSignal`, called from `src/farmbench/engine/finance-system.ts:146` inside `runTick` (`src/farmbench/engine/tick.ts:99-104`).
- Dedupe key prevents a second charge for the same source/topic/day across the year boundary.

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
