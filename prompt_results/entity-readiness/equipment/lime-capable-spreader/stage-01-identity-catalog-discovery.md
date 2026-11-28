# Stage 1: Identity, catalog and discovery

Entity: `lime_capable_spreader` (Lime-capable spreader). This stage is classified from current source only; no dispatcher probe was run in this re-audit.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable/recoverable | Pass | source-verified |
| Settled/durable | n/a | source-verified |
| Repeatable/economical | n/a | source-verified |

## Evidence matrix

| Claim | Source symbol | Evidence class | Verdict |
|---|---|---|---|
| Exposed: exactly one catalog row and operation set | `src/farmbench/catalog/data/equipment.json; catalog/equipment.ts#EQUIPMENT_OPERATIONS; tools/registry/machinery.ts#machineryToolEntries` | source-verified | Pass |
| All cited source symbols exist and are live or explicitly annotated | `grep of current src/farmbench/**/*.ts` | source-verified | Pass |

## Complete trace

- Catalog: `src/farmbench/catalog/data/equipment.json` has exactly one `id: lime_capable_spreader` row (`Lime-capable spreader`, kind `spreader`, T1, 75 hp required, 12.2 m, catalog rate null (rate set by lime tool), capabilities [fertilize], crop_scope [] (none published), purchase 2,400,000¢, used 1,260,000¢, lease 54,000¢/month, lead 7 days).
- Loader: `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (line 177) validates the row; `EQUIPMENT_OPERATIONS` (line 8) contains every cited operation.
- Registration: `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (line 702) publishes the machinery tools provider-visible; `providerVisibleTools` filters placeholders (registry.ts:736-738) and `exportToolSchemas` publishes the closed schema (registry.ts:802-820).
- No shadow entry: `TOOL_REGISTRY` enforces unique names; `configureToolEntries` is an explicit alias (machinery.ts:128), not a second registration.

## Findings touching this stage

- COMMON-01 [Medium] — A second purchase of the same equipment id is not refused (see `findings-and-fixes.md`).
- COMMON-06 [Medium] — `recommendationId` on `buy_machine` is handler-only, absent from the closed provider schema (see `findings-and-fixes.md`).
- COMMON-07 [Medium] — Implement has no onboard tank; the 5 L reserve is enforced on the tractor only (see `findings-and-fixes.md`).
- COMMON-08 [Medium] — Night lay-up needs a covered shed and an explicit request in `standard`, and skips silently without one (see `findings-and-fixes.md`).
- COMMON-02 [Low] — Three prompt-cited machinery-system symbols are module-private, not exported (see `findings-and-fixes.md`).
- COMMON-03 [Low] — `configureToolEntries` is a barrel alias, not a second registration (see `findings-and-fixes.md`).
- COMMON-04 [Low] — Auction fees are applied by `auctionSettlement`, not by `auctionRealisedGrossCents` (see `findings-and-fixes.md`).
- COMMON-05 [Low] — Repair downtime is not simply '2 or 4 days' (see `findings-and-fixes.md`).
