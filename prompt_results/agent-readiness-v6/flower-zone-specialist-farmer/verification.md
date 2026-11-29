# Verification — The flower-zone specialist farmer

Control: seed **1** recorded (not executed); ruleset **`standard`**, zone claims qualified as **`realism_v1`**-gated (`README.md:14`); scenario **`standard`**; canonical `buildStartingState`; horizon **365 days / 1460 ticks**. No dispatcher probe or live model provider (no authorization): runtime **not runtime-probed**. Evidence: source-verified / committed-artifact / historical.

## Method

Read the current `lat.md/` map, `README.md`, `CHANGELOG.md` source-first, then re-derived claims directly from `src/farmbench/` following `TOOL_REGISTRY` → visibility/schema → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/NAV → invariants. Searched for callers of every named helper; every prior finding was re-checked against current source.

## Claims re-verified this run

| Prior claim | Current source | Result |
|---|---|---|
| no flower zone alert line (ZO-05) | `zone-observability.ts:488-490,619-641` | **fixed** |
| no cull outlet (ZO-06) | `markets.json:108-122` | **fixed** |
| buyer standing missing (AUD-03) | `market-channels.ts:359` | **fixed** |
| zone path opt-in (ZO-04) | `README.md:14` `realism_v1` gate | **reproduces** |
| heat rule ignores flowers (AUD-02) | `crop-zones.ts:1343-1377`, `timing-curves.ts:595-653` | **reproduces** |
| no flower crop/stem unit (AUD-01) | `schemas.ts:68`, `flower-contract.ts:25` | premise stale |

## Limits

- No runtime probe/authorization: no dispatcher success, per-zone parity, or seed-1 profitability is claimed. `bun test`, full check chain, and live providers not run, per prompt.
- Committed artifacts (`markets.json`, `README.md`, `CHANGELOG.md`) are dated corroboration only.
- Technical support **partial** (ZO-04, AUD-02 open; zone claims require `realism_v1`). Economic viability **not verifiable** from source, reported separately.
