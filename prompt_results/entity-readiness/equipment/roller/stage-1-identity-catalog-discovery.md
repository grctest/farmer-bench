# Stage 1 — Identity, catalog and discovery

Stage verdict: **Fully functional**. Evidence class: **source-verified** (catalog JSON + loader), with schema/domain intent marked **committed-artifact** where noted.

The catalog publishes exactly one `roller` entry with the required literals, and `roll` is a first-class catalog operation reachable through the machinery status read. No duplicate or shadow registration was found.

## Evidence matrix

| Claim | Class | Source symbol / file:line | Gate |
|---|---|---|---|
| Exactly one catalog entry `roller`, unique ID enforced | source-verified | `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/equipment.ts:170-177` | Exposed, Settled |
| Literals T1 / 75 hp required / 6.1 m / `roll` / prices 700000, 367500, 15750 / lead 0 | source-verified | `equipment.json` (`roller` row); `equipment.ts:87-125` (schema) | Exposed, Effective |
| `EQUIPMENT_OPERATIONS` exposes real `roll`, not a stub | source-verified | `src/farmbench/catalog/equipment.ts:8-29,244-266` | Exposed |
| Tractor-mounted implement requires a compatible tractor at load | source-verified | `equipment.ts:211-215,223-242` | Reachable |
| Provider-visible machinery tools published once | source-verified | `src/farmbench/tools/registry/machinery.ts:180`; `src/farmbench/tools/registry.ts:380,432-441,520,586` | Exposed |
| Status read names the implement by `equipmentId` and `machineId` | source-verified | `machinery.ts:239-300` | Observable |
| Three price figures are consumed (not inert) | source-verified | `machinery.ts:334,352-355,438-445,705,721-725` | Effective |

## Full trace

- **Public tool / action + exact schema:** `get_machinery_status` (domain `machinery`, action `status`, phase `*`, generated closed schema via `src/farmbench/tools/registry.ts:392-427`; `inputSchema` has no required args). Discovery read `get_field_status`/`get_crop_guide` (`src/farmbench/tools/registry/observability.ts:185,777`) expose trafficability and crust risk but do not name the implement; the machinery status read does.
- **Registration / availability predicate:** single entry at `machineryToolEntries` (`machinery.ts:180`); `TOOL_REGISTRY` rejects duplicate names (`registry.ts:432-441`); `providerVisibleTools` excludes only placeholders (`registry.ts:520`); no `available:` predicate on machinery tools, so the roller is discoverable from day 1.
- **Handler:** `get_machinery_status.invoke` (`machinery.ts:190-303`).
- **Engine mutation:** none (read-only).
- **Scheduler / Night caller:** n/a for discovery; catalog loaded once into `ToolInvocationContext.catalog` and consumed by buy/lease.
- **Persisted state + invariants:** catalog data is validated by `parseEquipmentCatalog` (`equipment.ts:164`); duplicate IDs rejected at `:170-177`; catalog references re-checked at commit (`assertNoCatalogReferences`, documented in `lat.md/remediation-state.md`).
- **Observation / alert:** per-machine rows include `equipmentId`, `resaleValueCents`, `fullConditionValueCents`, `saleQuoteCents`, `freezing`, `coldStartRiskPct` (`machinery.ts:239-300`).
- **Ledger / NAV settlement:** n/a at this stage; price literals are later consumed by acquisition and resale.
- **Exact source symbols:** `parseEquipmentCatalog` `equipment.ts:164`; `EQUIPMENT_OPERATIONS` `equipment.ts:8`; `assertNoOrphanImplements` `equipment.ts:224`; `assertOperationCoverage` `equipment.ts:245`; `machineryToolEntries` `machinery.ts:180`; `TOOL_REGISTRY` `registry.ts:380`; `exportToolSchemas` `registry.ts:586`.

## Result

All stage-1 gates pass. No finding is raised. The only caveat is that implement naming comes from the machinery status read rather than the crop/field reads, which is one of the two alternatives the prompt allows.
