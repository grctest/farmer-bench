# Verification — Pure tenant farmer

Current-source re-audit (batch 064). This document records how each claim was checked and what was **not** verified. Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Method

- **source-verified**: direct reads of `lat.md/` design/implementation docs and the named `src/farmbench/**` symbols, following `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → scheduler/Night → observation → scoring → invariants.
- **committed-artifact**: dated reference evidence (`docs/reference/scripted-year-baseline.json`), which marks published seeds 1–3 unprofitable; it is not proof of today's dispatcher behavior.
- **historical**: prior-audit leads retained only where current source reconfirms them.
- **runtime-probed**: none. No `bun test`, no full check chain, no live model provider and no fixed-seed dispatcher probe were run (no operator authorization).

## Per-finding re-verification

| Finding | Prior status | Current-source check | Result |
|---|---|---|---|
| F20-01 | Open | `obligations-night.ts#PAYABLE_SCHEDULED_KINDS` read directly; `lease-engine.ts#CROP_SHARE_KIND` = `crop_share_settlement` and is not in the set. | **Still open** |
| F20-02 | Open | `leases.ts#settle_crop_share` and `lease-engine.ts#settleDueCropShare` both read `accountBalanceCents(..., 'crop_sales')`; rent floored but revenue basis unchanged. | **Still open** |
| F20-03 | Open | `settle_crop_share` inputSchema property list still contains the economics keys; handler's `ignoredArgs` list filters them. | **Still open** |
| Prior money-mint | Fixed | Crop-share requires graded `bu` lot, engine price and `sellSpotLot` consumption. | **Remains fixed** |
| Prior flex suppression | Fixed | Caller revenue/trigger ignored; landlord floored at annual rent. | **Remains fixed** |

## Claims deliberately not made

- No claim that a dispatcher path succeeds; source-derived truth can establish a defect but not runtime success.
- No claim of seed-1 persona profitability; the committed reference is unprofitable on all three published seeds and was not re-probed.
- No claim that lease notices, auctions or acreage filings executed in a run; only their registration, wiring and persisted seams were read.

## Sources read

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/v6-remediation.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/land-water.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/enterprise-economics.md`, `lat.md/compliance-trade.md`, `lat.md/information-programs.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/scheduler.md`, `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/season-workflows.md`; and source files `tools/registry/leases.ts`, `tools/registry/land-auctions.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `engine/lease-engine.ts`, `engine/finance/obligations-night.ts`, `engine/scoring.ts`, `engine/state/nav.ts`, `engine/water-rights.ts`, `engine/programs.ts`, `engine/observe.ts`, `engine/state/invariants.ts`, `runner/dispatcher.ts`.
