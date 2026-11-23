# Stage 1 — Orientation

Before selling, the agent needs to see each lot's lineage, any custody gap, and the current chain-audit status. The general read surface is healthy — `buildObservation` publishes fields, herds, opportunities and a large alert set — but it contains **no** lot lineage, custody-gap or audit-status view. The only audit read is `get_chain_audit`, which the agent must guess to call; nothing in the observation invites it.

## What works

- `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:667-699`) is live and publishes cash, `fields`, `herds`, `domains`, `capacity`, `pendingInputs`, `opportunities` (`Observation` shape at `:444-520`) and a ~30-source alert list (`:935-969`). [[lat.md/tools#Agent tools#Observations]]
- `get_chain_audit` is a registered tool (`src/farmbench/tools/registry/foundation.ts:103-107`, order 134, domain `chains`) whose handler returns `chainAuditReport(state)` (`:582-583`). It is phase-safe `M/A/E` like other reads. [[lat.md/tool-catalog#Tool catalog#Info, compliance, and systems]]
- `get_apiary_quality` (`foundation.ts:95-100`) surfaces per-colony `chainAudit` rows (`:413`) and reputation/buyer standing, so a beekeeper can see colony-level custody entries — but not lot-origin metadata.
- Field/work-order reads (`observe.ts:672-699`) expose soil and crop stage; caller-price rejection at the sale boundary is well documented in the provider prompt (`src/farmbench/providers/prompt.ts:98`).

## What is broken or missing for an AI agent

- **No lineage or custody in the observation.** The `Observation` interface (`observe.ts:444-520`) has no `chainAudit`, `lotLineage`, `custodyGaps` or `traceability` field; `buildObservation` never reads `state.chainAudit`. The alert assembly (`observe.ts:935-969`) has chain-free sources only; `standingDutyAlerts` is a workforce roster helper (`src/farmbench/engine/workforce.ts:329-350`), not lifecycle-chain duties. An agent cannot tell from `get_observation` that a lot is untraced. [[lat.md/tools#Agent tools#Observations]]
- **No lot-provenance read tool.** Grepping `src/farmbench/tools/**` finds no `get_lot_provenance`/`get_lot_status`; `sample_lot` (`src/farmbench/tools/registry/markets-specialty.ts:414`) is a specialty identity sampler, not a lineage readout. `traceabilityLotId` (`src/farmbench/engine/food-safety.ts:219-221`) merely echoes `UNTRACEABLE` in a sale receipt *after* the sale is attempted.
- **`get_chain_audit` is undiscoverable.** It has no entry in `src/farmbench/tools/input-schema-fallbacks.json` and no dedicated schema, so it falls back to `['action']` + `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:376-382`). It is not offered as an opportunity or alert by `buildObservation` (`:1215`), so a tool-only agent has no prompt to call it before selling. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- **What the audit tool returns is mostly `missing`.** `chainAuditReport` (`src/farmbench/engine/chain-audit.ts:33-82`) enumerates every duty in `LIFECYCLE_CHAINS` (`src/farmbench/engine/lifecycle-chains.ts:404-411`), including crop-season and value-added duties that no production caller ever records. Orientation therefore reports permanent gaps the agent cannot close (see stage 7).

## How to fix

1. Add `chainAuditSummary`, `untracedLotIds` and `custodyGaps` to `Observation` (`observe.ts:444-520`) and populate them from `chainAuditReport` and `traceabilityComplete` in `buildObservation` (`:667-699`).
2. Add a `chainAuditAlerts()` / `traceabilityAlerts()` source to the alert assembly (`observe.ts:935-969`) with `enablingTool` pointing at the lineage tool, so an untraced lot is visible before the sale.
3. Register a `get_lot_provenance` read tool that returns a lot's `id`, `productId`, `origin`, `seedLotId`, `harvestReport`, `processedFromLotId` and `traceabilityComplete` verdict, and surface it as an opportunity via `visibleProfitOpportunities` (imported at `observe.ts:32`).
4. Give `get_chain_audit` an explicit schema entry in `input-schema-fallbacks.json` so its argument surface is unambiguous.

## Evidence

Source-verified: `observe.ts:32,444-520,667-699,935-969,1215`; `foundation.ts:95-107,413,582-583`; `workforce.ts:329-350`; `input-schema-fallbacks.ts:376-382` and `input-schema-fallbacks.json` (no `get_chain_audit` key); `markets-specialty.ts:414`; `food-safety.ts:219-221`; `lifecycle-chains.ts:404-411`. Runtime dispatcher probe unavailable (observed `Canonical JSON does not allow values of type undefined`, exit 1; brief anticipates EIO), see folder README.
