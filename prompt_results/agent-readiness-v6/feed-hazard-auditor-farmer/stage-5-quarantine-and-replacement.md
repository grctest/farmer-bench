# Stage 5: Quarantine and replacement — feed-hazard auditor farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are **historical/committed-artifact** leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain, or live provider was run — runtime behavior is **not re-probed**. Design context: 365-day horizon, four phases; no run seed/ruleset/opening scenario is claimed as evidence.

## Verdict
Technical support: **Partially functional** — a real quarantine/hold/dispose workflow exists, but it is hidden behind an undeclared sub-action and the tool description does not advertise it.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Public quarantine action exists | `manage_livestock action=manage_feed_safety` → `feedSafetyFollowup` `registry-livestock-followups.ts:1178-1240`, registered `:1396-1397` | source-verified | pass |
| Sub-actions | `sample` (read-only assay) `:1192-1204`; `hold` sets `quarantined:true` `:1206-1217`; `release` `:1218-1228`; `dispose` splices lot + posts inventory debit `:1229-1240` | source-verified | pass |
| Feed gate honors hold | `registry-livestock.ts:428-438` rejects with reason + enablingTool | source-verified | pass |
| Replacement paths | `mix_tmr` `tools/registry/inputs.ts:585-587`; `manage_storage` dry/aerate `tools/registry/storage.ts:1519-1523` | source-verified | pass |
| Schema/description gap | generated `manage_livestock` keys lack `feedSafetyAction`/`inventoryLotId`; description `livestock.ts:90` omits manage_feed_safety; handler reads both `registry-livestock-followups.ts:1185-1187` | source-verified | **gap (F3)** |
| No invented tool | quarantine is a sub-action of an existing tool, not a standalone public tool | source-verified | pass |

## Complete trace
- **Tool**: `manage_livestock` (livestock, M/A/E). Sub-action read from `action|verb|feedSafetyAction`; lot id from `inventoryLotId|lotId` (snake alias mirrored at dispatch).
- **Handler**: `feedSafetyFollowup` mutates `state.inventory` and posts ledger for disposal.
- **Night**: quarantined lot cannot be fed; held lot still ages at Night via `market-system.ts` shrink (no exemption verified).
- **Observability**: `observe.ts:454` names `manage_livestock action=manage_feed_safety` as an enabling tool for hazard notices.
- **Finding**: F3 (Medium).
