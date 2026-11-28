# Stage 12: Profit and repeatability — paid weather service

**Stage verdict: Not verifiable.** Repeat subscription periods are mechanically distinct, but avoided-loss value is unmeasured.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Repeat period | `src/farmbench/engine/info-subscriptions.ts#createActiveSubscription:102-120` | source-verified | new 365-day record with its own expiry |
| Freshness clock | `src/farmbench/tools/registry/info-advice.ts:498,609-610` | source-verified | new read gets a new 3-day expiry |
| No A/B probe | `docs/reference/scripted-year-baseline.json` | committed-artifact | dated baseline; no three-source weather comparison exists |

## Complete end-to-end trace

- Night: `advanceAdviceNight` (`src/farmbench/engine/market-advice.ts:318-397`) resolves due requests into `deliveredSignals`/`lastPriceSignal`, called from `src/farmbench/engine/finance-system.ts:146` inside `runTick` (`src/farmbench/engine/tick.ts:99-104`).
- No fixed-seed dispatcher probe was authorized, so no avoided-loss NAV delta is claimed.

## Findings at this stage

PW-01/PW-02 limit technical support; economics not verifiable.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
