# Verification record — postharvest lines

## Constraints honored

- Design docs read directly: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`. `lat` CLI was not on PATH and semantic search had no key, so direct reads and `grep` were used, as the contract permits.
- Work was source-first against current `src/farmbench`; no prior audit folder was used to establish status.
- Not run: `bun test`, full `check` chain, dispatcher probe, any live model provider. Runtime behavior is **not re-probed**; no runtime success is claimed.
- Not modified: `src/`, `tests/`, catalogs, config, `lat.md/`, `plan-prompt/`.

## Symbol existence checks (grep, source-verified)

| Cited symbol / name | Status | Location |
|---|---|---|
| POSTHARVEST_LINES / isPostharvestLineId / MAX_POSTHARVEST_LINES = 8 / POSTHARVEST_PROCESSING_WINDOW_DAYS = 7 | present | engine/postharvest.ts:27/211/95/98 |
| Four profile rows with stated capital/capacity/trim/premium | present | engine/postharvest.ts:27-72 |
| buildPostharvestLine / processHarvestLot / pruneProcessedDays / kgToLotUnit | present | engine/postharvest.ts:227/301/182/151 |
| Distinct eight-line cap vs six-line cap | present | postharvest.ts:95 vs value-added-processing.ts:202 |
| Seven-day retention vs three-key invariant | CONFLICT (F1) | postharvest.ts:196 vs invariants-extra.ts:134 |
| `${lot.id}-GRADED` id minted without collision check | present (F2) | engine/postharvest.ts:370; invariants.ts:1014-1017 |
| finishedGoodPriceCentsPerKg / finishedGoodSaleGate processed_* only | present; exclude graded lots (F4) | engine/value-added-processing.ts:145/260 |
| advanceProcessingNight postharvest branch | ABSENT (F3) | engine/value-added-processing.ts:603-643 |
| build_postharvest_line / process_harvest_lot / get_postharvest_status | present exactly once each, no placeholder | tools/registry/crop-animal-expansion.ts:67/97/128 |
| TOOL_REGISTRY / providerVisibleTools / exportToolSchemas / availableToolsForState | present | tools/registry.ts:401/541/607/519 |
| validateToolArgs / normalizeToolArgKeys / invokeTool | present | runner/tool-validation.ts:39; registry-types.ts:311; dispatcher.ts:805 |
| REJECTED_PRICE_ARG_KEYS / fallbackArgKeysFor | present | tools/input-schema-fallbacks.ts:94/709 |
| postharvestView live caller | present | engine/observe-views.ts:3283-3293; observe.ts:2506 |
| postharvest spoilage/age alert | ABSENT (F3, F7) | engine/observe-alerts.ts#valueAddedAlerts only |
| sell_direct lien guard argument | product id, not lot id (F6) | tools/registry/market-channels.ts:338-348 |
| runTick / assertStateInvariants / structureNavBasisCents | present | engine/tick.ts:80; invariants.ts#assertStateInvariants; scoring.ts:273 |

## Design/committed artifacts consulted (dated evidence only)

- `lat.md/crop-operations.md` — specialty post-harvest intent and graded-lot lifecycle (committed-artifact).
- `lat.md/marketing-channels.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/plan-prompts.md` — channel, NAV and current implementation map (committed-artifact).
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `README.md`, `CHANGELOG.md` — dated remediation history; not entity proof (historical/committed-artifact).

## Claims classified

- `source-verified`: profile values, distinct caps, registration/schema/availability, handlers, grade/premium mutation, invariant conflict, duplicate id path, observation and NAV.
- `committed-artifact`: exported fallback schema JSON and `lat.md`/README/CHANGELOG docs.
- `runtime-probed`: none.
- `historical`: remediation notes used only for context.

## Arithmetic sanity (source-derived, not runtime)

- Per-line gross ceiling per full-capacity day: `capacityKgPerDay x (1 - trimLossPct) x lot value/kg x (1 + valuePremiumPct/100)`, minus labour at 30¢/min and energy at 1-3¢/kg; the premium is capitalized into lot value, not settled from a register (F4).
- Window arithmetic: days `now-7 … now` permit up to 8 retained keys; the invariant allows 3, so four distinct processing days are enough to throw on the next tick (F1).
- No independent eight-line cap violation was found: `buildPostharvestLine` checks 8 and `invariants-extra.ts:129` checks 8.
- No runtime 365-day fixed-seed run was performed; terminal-state and profitability claims are explicitly **not** made.
