# Stage 4 — Mitigation

Question: can the agent move machines and sandbag stores, and does it mutate state?

## Design intent

`lat.md/tool-catalog.md#Tool catalog` adds incident opening/response/status in operations; `lat.md/tool-domains.md#Schema fallbacks` requires expressible arguments.

## What works (source-verified)

- `src/farmbench/engine/emergency-response.ts#respondToIncident` (`:318-409`) validates incident id/status/action (`:324-341`), charges `step.costCents` ×1.5 if escalated (`:334-335`), rejects duplicate actions (`:336-338`), posts a balanced `repairs`/`cash` ledger entry (`:360-376`) and marks `contained` when all three actions are done (`:354-359`).
- The flood playbook costs 3,500 (`move_machinery`), 2,500 (`sandbag`) and 3,000 (`pump`) cents with a 2-day deadline (`emergency-response.ts:40-53`).
- `#applyPlaybookAssetEffect` (`:170-205`) sets `floodSafe: true` on all machines for `move_machinery` and `floodProtected: true` on all structures for `sandbag`; result data echoes the flags (`:401-406`). `src/farmbench/tools/registry/infrastructure.ts#protect_flood_assets` (`:729`) offers targeted protection with `assetId`/`fieldId` fallback keys.
- `respond_to_incident` is registered phase-aware in `tools/registry/emergency-response.ts:46` with closed/fallback schemas including `incidentId`, `incident_id` and `action`.

## What is broken / missing for an AI agent

- Blanket flags are applied to the entire fleet/inventory for two cheap actions (`emergency-response.ts:176-194`), while the targeted `protect_flood_assets` path exists separately. There is no cost or reason to prefer triage, so the intended "which assets to save" decision is dominated by the blanket playbook.
- `pump` (3,000c) has **no** asset effect (`applyPlaybookAssetEffect` returns state unchanged for it), yet it is required for `contained`. It is a pure cash cost with no modeled water-level reduction.
- `coldStore` is set only for `power_outage/check_cold_chain` (`:196-205`); sandbagging a cold store does not tag it, so the lens's central asset stays invisible (stage 1).

## How to fix

- Scope `move_machinery`/`sandbag` to caller-selected asset ids (or consume `protect_flood_assets` inside the playbook) and price per asset.
- Give `pump` a modeled effect (reduce `outstandingFloodDays` or damage severity) and tag cold stores during flood mitigation.
