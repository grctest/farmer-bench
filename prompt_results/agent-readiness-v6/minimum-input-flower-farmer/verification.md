# Verification — The minimum-input flower farmer

Control: seed **1** recorded (not executed); ruleset **`standard`**; scenario **`standard`**; canonical `buildStartingState`; horizon **365 days / 1460 ticks**. No dispatcher probe or live model provider (no operator authorization): runtime **not runtime-probed**. Evidence: source-verified / committed-artifact / historical.

## Method

1. Read current `lat.md/` map, `README.md`, `CHANGELOG.md` (source-first), then re-derived every claim directly from `src/farmbench/`.
2. Followed `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants.
3. Searched for callers of every named helper; a helper/constant/state field with no live caller is reported as a gap, never as proof of a working loop.
4. Re-checked every prior finding against current source; resolved items are listed in `findings-and-fixes.md` and not re-reported as open.

## Claims re-verified this run

| Prior claim | Current source | Result |
|---|---|---|
| no flower crop id/unit/channel (AUD-01) | `catalog/schemas.ts:68`, `flower-contract.ts:25`, `markets.json:91-122` | premise stale — not a defect |
| heat rule ignores flowers (AUD-02) | `crop-zones.ts:1343-1377`, `timing-curves.ts:595-653` | **reproduces** |
| no per-cut labour (MI-04) | `crop-completion.ts:1359-1399` | **fixed** |
| no no-cooler mode (MI-05) | `flower-quality.ts:127,145-152`; `crop-quality.ts:1040` | **partial** (no caller) |
| no cull outlet (MI-06) | `markets.json:108-122`, `direct-channels.ts:76` | **fixed** |
| buyer standing missing (AUD-03) | `market-channels.ts:359` | **fixed** |

## Limits

- No operator authorization for a minimal fixed-seed public-dispatcher probe; no runtime success/failure is claimed. `bun test`, the full check chain, and live providers were not run, per prompt.
- Committed artifacts (`markets.json`, `varieties.json`, `CHANGELOG.md`) are dated evidence; they corroborate but do not prove today's dispatcher behavior.
- Economic viability (saved input spend vs grade/price/spoilage) is **not verifiable** from source alone and is reported separately from technical support.
- Technical support verdict: **partial** (AUD-02, MI-05 open). Economic verdict: **not verifiable**.

## Renewal verification

Renewed 2026-11-30 by direct source reads only. No runtime provider, fixed-seed dispatcher probe, `bun test`, or full suite was run. Exact reads used: symbol-name greps across `src/farmbench/**/*.ts` for `applyFlowerHarvestCompletion`, `NO_COOLER_TEMPERATURE_C`, `advanceFlowerQuality`, `flower_cull`, `buyerStandingBlock`; targeted file reads of the handler/engine sites named in [findings-and-fixes.md](findings-and-fixes.md); registry provider-visibility via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; read `lat.md/remediation-state.md`, root `README.md` and `CHANGELOG.md` as committed-artifact context. All renewed status claims are source-verified; runtime behavior is not re-probed.
