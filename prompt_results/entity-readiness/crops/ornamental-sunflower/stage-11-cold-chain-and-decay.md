# Stage 11 — Cold chain and decay — Partially functional

**Verdict: Partially functional.** Claims are **source-verified** from direct reads of current source; dispatcher-path claims are `runtime-probed: NOT RUN`. Prior folder text is `committed-artifact` only.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Cooler asset now exists — old OS-01 resolved | infrastructure-assets.ts:137,305,379,423; storage.ts:1518,1537,1043-1143 | source-verified | Executed | Capacity in bunches. |
| Nightly stem decay and price | flower-quality.ts#advanceFlowerQuality:138; market-sale-paths.ts#settledLotPriceCents | source-verified | Effective | No-cooler default 24 °C/55%. |
| No immediate cooling gate at cut | crop-completion.ts:1190-1417 | source-verified | Reachable | Warm first night priced after the fact. |
| Oilseed self-heating not applied | grain-handling.json#sunflower_flowers (ornamental class) | source-verified | Executed | Fail-closed. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (registry-types.ts:357), `validateToolArgs` (runner/tool-validation.ts:43), `invokeTool` (runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (registry.ts:715) filters by phase/domain/state; args normalized/validated before handlers — source-verified.
- **executed** — Hold gate exists but is not invoked at cut completion — source-verified.
- **effective** — Engine mutations consume persisted field, stand, lot and ledger truth rather than caller labels — source-verified; runtime-probed NOT RUN.
- **observable** — `buildObservation` (engine/observe.ts:2702), `get_field_status` (tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (engine/ledger.ts:141), `scoreFarmRun` (engine/scoring.ts:968), `assertStateInvariants` (engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.

## Stage findings

- OS-01 (Medium): post-cut cooling is optional.
