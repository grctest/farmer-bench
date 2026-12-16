# Stage 5 - Settlement

Verdict: **Partially functional**.

Goal: information costs and any resulting marketing decision post once and reconcile with NAV; a read-only value-of-information readout is a finding if it never changes a decision.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Cost posting | sensor purchase and subscription prepay are catalog-priced cash expenses with `INSUFFICIENT_FUNDS` guards (`info-economy.ts` handlers); strip trial setup uses `payCash` with the trial's `costCents` (`info-economy.ts`, `run_strip_trial` branch) | source-verified |
| NAV | installed sensors are priced by `sensorResidualCents` (`src/farmbench/engine/info-sensors.ts:272`) inside `src/farmbench/engine/scoring.ts:370` | source-verified |
| Durable state | sensor/subscription records persist on state and survive the year boundary via dated expiry (`infoNotExpired`); strip-trial state is invariant-checked | source-verified |
| Idempotence | purchase guards (`duplicateActiveSensor`, `hasActiveSubscription`) prevent double-buying the same asset; Night trial settlement is keyed per record/year | source-verified |
| Value-of-information | `get_value_of_information` (`src/farmbench/tools/registry/info-value.ts`, order ~80) projects forecast calibration and trial estimates; pure read, no mutation | source-verified |
| Decision coupling | no engine path consumes the VoI readout or the trial recommendation; marketing plans record intent but do not settle from it | source-verified |

## Gate results

- Exposed: pass.
- Reachable: pass.
- Executed: pass - costs post synchronously; NAV reconciles through the scoring fold.
- Effective: **partial** - information changes observation and the agent's beliefs, but no priced decision consumes it; the VoI readout is display-only (F110-02).
- Observable: pass.
- Settled/durable: pass - costs and assets persist and are reflected in NAV without minting value (`sensorResidualCents` <= cost).
- Repeatable/economical: **not established** - economics is agent-mediated and no 365-day evidence was produced in this audit.

No Critical or money-mint defect found. The open economic question (does bought information pay?) is reported, not claimed.
