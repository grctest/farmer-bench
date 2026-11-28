# Stage 5 — Playbooks: are incident playbooks consumable into real actions?

Purpose: verify scouting, claims and replanning actions mutate state. **Verdict: three tools reach the playbooks, but the expensive replant actions are notice-only.**

## Design intent

`lat.md/compliance-trade.md#Records and logbooks`:73 and `#Compliance filings`:9 for claims; `lat.md/tool-domains.md#Registry groups`:9 for emergency tools.

## Source verification

- `emergency-response.ts:29-140` `INCIDENT_PLAYBOOKS` defines real actions with costs and deadlines for flood, outage and replant_squeeze `[source-verified]`.
- `respondToIncident` (`:318-409`) posts ledger entries and calls `applyPlaybookAssetEffect` (`:379`) `[source-verified]`.
- `applyPlaybookAssetEffect` (`:171-206`) mutates machinery/structures only for flood and outage actions; `replant_field`/`order_seed` fall through unchanged (H2) `[source-verified]`.
- Three registered tools expose incident operations (`tools/registry/emergency-response.ts`, `tools/registry/events.ts`, `tools/registry/disaster-aid.ts`) `[source-verified]`.

## What works

Flood sandbagging and machinery moves, and outage cold-chain checks, produce real state changes; claims and scouts produce ledger/notice effects.

## What is broken or missing for an AI agent

- **H2:** paying 2,200c/3,200c for replanning actions returns success but leaves the stand, seed inventory and work orders untouched `[source-verified]`.

## How to fix

Implement the `order_seed` and `replant_field` branches in `applyPlaybookAssetEffect` using existing crop-completion authorities. See `findings-and-fixes.md` H2.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
