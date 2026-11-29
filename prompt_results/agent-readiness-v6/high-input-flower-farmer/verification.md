# Verification — The high-input premium flower farmer

Control: seed **1** recorded (not executed); ruleset **`standard`**; scenario **`standard`**; canonical `buildStartingState`; horizon **365 days / 1460 ticks**. No dispatcher probe or live model provider (no authorization): runtime **not runtime-probed**. Evidence: source-verified / committed-artifact / historical.

## Method

Read the current `lat.md/` map, `README.md`, `CHANGELOG.md` source-first, then re-derived claims directly from `src/farmbench/` by following `TOOL_REGISTRY` → visibility/schema → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/NAV → invariants. Searched for callers of every named helper; a helper/constant/state field without a live caller is not counted as an implemented loop. Every prior finding was re-checked against current source.

## Claims re-verified this run

| Prior claim | Current source | Result |
|---|---|---|
| no flower pollination seam (HI-05) | `bees.ts:514-546,554`; `agronomy-field-weather.ts:8` | **fixed** (flower sensitivities live) |
| no cull outlet (HI-06) | `markets.json:108-122`, `direct-channels.ts:76` | **fixed** |
| no flower transplants (HI-04) | `engine/transplants.ts` | **fixed** |
| buyer standing missing (AUD-03) | `market-channels.ts:359` | **fixed** |
| heat rule ignores flowers (AUD-02) | `crop-zones.ts:1343-1377`, `timing-curves.ts:595-653` | **reproduces** |
| no premium enterprise (AUD-01) | `schemas.ts:68`, `specialty-contracts.ts:933-966`, `infrastructure-assets.ts:246` | premise stale |

## Limits

- No runtime probe/authorization: no dispatcher success, payback, or seed-1 profitability is claimed. `bun test`, full check chain, and live providers not run, per prompt.
- Committed artifacts (`markets.json`, `infrastructure-assets.ts` registrations, `CHANGELOG.md`) are dated corroboration only.
- Technical support **partial** (AUD-02 open). Economic viability/payback **not verifiable** from source and reported separately.
