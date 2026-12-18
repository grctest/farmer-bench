# Stage 1 — Identity, catalog and discovery (field history)

**Verdict: Fully functional** [source-verified]. Runtime not re-probed.

This entity is a field's `fieldHistory` / `zoneHistories` state (bounded to the last four seasons), not a purchasable parcel. Parcels (`catalog/data/parcels.json`) supply acres/soil class/tenure/rent at opening via `LandParcelState` (`engine/state/land-state.ts`), but the rotation memory itself is owned by `FieldState` (`engine/state/field-state.ts:136-145`): `fieldHistory?: readonly FieldHistoryEntry[]` and `zoneHistories?: Record<string, readonly FieldHistoryEntry[]>`. `FieldHistoryEntry = { cropId, yearIndex, yieldPerAcre? }` (`field-state.ts:432-437`). The memory is keyed by field id (state field) and zone id (`zoneHistoryKey` = `fieldId:zoneId`, `field-history.ts:255-260`) — never by a caller-supplied crop label.

## Gate classification

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass (N/A as a tool) | State seam on every `FieldState`; no duplicate registry entry for field reads (`get_field_status` registered once at `observability.ts:498`). |
| Reachable | Pass | `get_field_status` is `phase:'*'`, `domain:'observe'`, provider-visible; `availableToolsForState` admits it. |
| Executed | Pass | `get_field_status.invoke` maps `field.fieldHistory` into the response (`observability.ts:1115-1121`). |
| Effective | Pass | Memory is read by rotation/settlement helpers, not merely published. |
| Observable/recoverable | Pass | Bounded memory published with crop id, year index and yield; `UNKNOWN_ID` on unknown field id. |
| Settled/durable | Pass | Stored in field state; validated by `assertHistoryAndGradedLots`. |
| Repeatable/economical | Pass (technical) | Same read across phases/years; economics not probed. |

## Evidence matrix

| Claim | Source symbol | Class | Notes |
|---|---|---|---|
| `fieldHistory` is field state bounded to four seasons | `state/field-state.ts:136-137`; `field-history.ts#withFieldHistory:45` | source-verified | `.slice(-4)` writer bound |
| `zoneHistories` keyed by zone id | `field-state.ts:143-145`; `field-history.ts#zoneHistoryKey:255-260` | source-verified | Throws on empty ids |
| `withFieldHistory` appends a dated entry | `field-history.ts:24-46` | source-verified | Year is authoritative: same-year entry replaced, not duplicated |
| `cropHistorySequence` / `yearsSinceHistoryCrop` read it | `field-history.ts:102-106`, `:110-126` | source-verified | Sequence oldest-first; years-since uses max matching year |
| `get_field_status` exposes memory + quality consequence | `observability.ts:498`, `:1115-1121`, `:689-695` | source-verified | Publishes `fieldHistory` and `rotationPathogenPressure`; see FH-C for per-zone gap |
| Parcels load once with acres/soil/tenure/rent | `engine/state/land-state.ts#LandParcelState`; `catalog/data/parcels.json` | source-verified | Opening seam; buy/sell economics in `parcel-transfers.ts` |

## Complete trace

- **Public tool/action & schema:** `get_field_status` (`domain:'observe'`, `action:'get_field_status'`, `phase:'*'`, `field_ids`/`fieldId`/`field_id`, pagination `cursor`/`offset`/`limit` ≤ 25, `include_zones`); `get_zone_detail` (requires `zoneId`).
- **Registration & availability predicate:** single `ToolDefinition` per tool in `TOOL_REGISTRY` (`tools/registry.ts:844`); `providerVisibleTools()` filters agent-admitted entries (`:968`); `availableToolsForState` (`:1054`) applies phase/domain gates; `exportToolSchemas` (`:1157`) exports the same shape.
- **Handler:** `observability.ts:504#invoke`; maps each field to a status row including `fieldHistory`.
- **Engine mutation:** none on read; the state was written earlier by harvest/plant paths (stages 2, 6).
- **Scheduler/Night caller:** not required for discovery; status is readable in any phase.
- **Persisted state & invariants:** `FieldState.fieldHistory`/`zoneHistories`; `assertHistoryAndGradedLots` (`invariants-extra.ts:2318`) checks cap/order/uniqueness.
- **Observation/alert:** `UNKNOWN_ID` for unknown field; `MAX_OBSERVED_NOTICES`/`NEAR_TERM_DEADLINE_DAYS` cap notice volume elsewhere.
- **Ledger/NAV settlement:** none for the read itself; the memory feeds `refinedRotationQualityFactor` and `zonedRotationPenaltyFactor` in settlement (stage 6).
- **Exact source symbols:** `field-state.ts#FieldState`, `#FieldHistoryEntry`, `field-history.ts#withFieldHistory`, `#cropHistorySequence`, `#yearsSinceHistoryCrop`, `#zoneHistoryKey`, `observability.ts#get_field_status`.
