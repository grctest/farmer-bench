# 2 Establishment — colonies, siting, move planning

Evidence: source-verified. Helpers are not public tools (traced to live callers).

| Action | Exact path | Mutation / settlement |
|---|---|---|
| `manage_bees establish` | `registry-livestock-bees.ts:273-352` (catalog rules required `:277-284`; `max_colonies` cap `:285-291`; cash ≥ `hive_value_cents:292-298`) | `allocateColonyId` high-water (`apiary-gates.ts`, lat `livestock#Shared apiary gates`) prevents id reuse; ledger apiary debit/cash credit (`:318-334`), cash recomputed; colony starts yard, `placementConfigured:false` |
| `place` | `manageBeesPlace` (`registry-livestock-bees-actions.ts:84+`) → `assessHiveSiting` (`apiary-quality.ts:713`), `geographyForageFactor:515`, `driftExposureForPlacement:777` | placement factor persisted on colony; already-configured → `VALIDATION_ERROR` (`:100-104`) — agent must use `reposition` thereafter |
| `plan_move` | `planHiveMove` (`registry-apiary-upkeep.ts`, routed `registry-livestock-bees.ts:206`) → `parseHiveBriefing` (field/siteKind 1–64ch validation), `upsertApiarySeam` (40-entry trim), `requireStandPlan` (`STAND_PLAN_REQUIRED` only for paid-pollination colonies, lat `tool-plumbing#Apiary upkeep`) | briefing persisted as seam; `place`/`reposition` consume seam (move plan id echoed `bees-actions.ts:1363`) |
| Bloom/forage economics | `bloomBonusForField:813` (caller `apiary-quality.ts:1163`), `APIARY_BLOOM_CALENDAR`/`CALIBRATED_APIARY` (`calibrated-livestock.ts`) | consumed by `updateColony` forage/honey accrual + `forageIndex`; not caller-supplied (weather derived from seed when tMaxC absent, `manageBeesForage:1590-1606`) |

Live-caller check: `parseHiveBriefing/upsertApiarySeam/requireStandPlan` imported in bees-actions (`:53-58`) and upkeep (`loc: apply`); `assessHiveSiting` used by place + observation projection. Verdict: **Pass** source path. Note: establishment is direct-charge chore (see stage 3 cap), not scheduler work order.
