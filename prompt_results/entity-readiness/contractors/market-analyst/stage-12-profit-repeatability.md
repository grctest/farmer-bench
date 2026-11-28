# Stage 12: Profit and repeatability — market analyst

**Stage verdict: Not verifiable.** A second fresh read is mechanically repeatable, but the economics cannot be established from source.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Repeat cycle | `src/farmbench/tools/registry/info-advice.ts:367-376,557-581` | source-verified | a new day yields a new key, new lag and a new delivered signal |
| Value cap | `src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS:68` | source-verified | maximum 1% of engine quote regardless of report |
| No A/B probe | `docs/reference/scripted-year-baseline.json` | committed-artifact | dated baseline only; no advice-led comparison exists |

## Complete end-to-end trace

- Night: `advanceAdviceNight` (`src/farmbench/engine/market-advice.ts:318-397`) resolves due requests into `deliveredSignals`/`lastPriceSignal`, called from `src/farmbench/engine/finance-system.ts:146` inside `runTick` (`src/farmbench/engine/tick.ts:99-104`).
- A low-accuracy report still stages a signal; its effect is bounded by the 100 bps cap.
- No fixed-seed advice-led dispatcher probe was authorized, so no NAV delta is claimed.

## Findings at this stage

MA-04: economic viability not verifiable; technical support is partial (MA-01).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
