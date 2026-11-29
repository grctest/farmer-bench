# Verification — The mixed flower + oilseed sunflower farmer

Control: seed **1** recorded (not executed); ruleset **`standard`**; scenario **`standard`**; canonical `buildStartingState`; horizon **365 days / 1460 ticks**. No dispatcher probe or live model provider (no authorization): runtime **not runtime-probed**. Evidence: source-verified / committed-artifact / historical.

## Method

Read the current `lat.md/` map, `README.md`, `CHANGELOG.md` source-first, then re-derived claims directly from `src/farmbench/` following `TOOL_REGISTRY` → visibility/schema → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/NAV → invariants. Searched for callers of every named helper; every prior finding was re-checked against current source.

## Claims re-verified this run

| Prior claim | Current source | Result |
|---|---|---|
| no flower variety rows (MX-04) | `varieties.json:95-127`, `varieties.ts:190` | **fixed** |
| no flower lot namespace (MX-05) | `crop-completion.ts:1306` `FL-` | **fixed** |
| no cull outlet (MX-06) | `markets.json:108-122` | **fixed** |
| buyer standing missing (AUD-03) | `market-channels.ts:359` | **fixed** |
| heat rule ignores flowers (AUD-02) | `crop-zones.ts:1343-1377`, `timing-curves.ts:595-653` | **reproduces** |
| no flower NAV line (MX-07) | `scoring.ts`/`nav.ts` have no flower bucket; observation view only | **new (Low)** |
| no flower crop id / unit (AUD-01) | `schemas.ts:68`, `flower-contract.ts:25` | premise stale |

## Limits

- No runtime probe/authorization: dispatcher success, per-enterprise profit, and seed-1 profitability are not claimed. `bun test`, full check chain, and live providers not run, per prompt.
- Committed artifacts (`markets.json`, `varieties.json`, `sunflower.json`, `CHANGELOG.md`) are dated corroboration only.
- Technical support **partial** (AUD-02, MX-07 open). Economic viability **not verifiable** from source, reported separately.
