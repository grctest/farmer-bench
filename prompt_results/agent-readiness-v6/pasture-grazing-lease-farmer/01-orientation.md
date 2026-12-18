# Stage 1 — Orientation

**Persona:** grass renter (leased forage only; buys no pasture, formulates no TMR,
runs no health programmes).
**Evidence parameters:** seed `3` (declared, not executed), ruleset `realism_v1`,
opening `standard`, horizon 365 days / 1,460 ticks.
**Evidence classes used:** source-verified; no runtime probe.

## Scope

Before grazing, the agent must be able to see herd forage demand, leased acres or
AUM, standing forage, paddock rest/residual/fence/water and stocking density
through the public surface. This stage checks `get_herd_status`,
`get_field_status`, `manage_pasture action=status`, `check_rotation` and
`get_lease_status`.

## Tool surface and schema

| Tool / action | Registration | Phase / domain | Schema and reads | Availability predicate |
| --- | --- | --- | --- | --- |
| `get_herd_status` | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (order 130) | `*`, livestock | Hand-written schema: `herd_id`, `detail` (`herd|cohort|individual`), `cursor`, `limit` ≤25; mapped through `invokeE2` to live engine readers | none |
| `get_field_status` | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (order 1.5) | `*`, observe | Generated closed schema: `field_id`/`field_ids`, `include_zones`, `cursor`/`offset`, `limit` ≤25 | none |
| `manage_pasture action=status` | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (order 24) | `M/A/E`, field_work | Generated schema carries `action`, `field_id`, `acres`, `forage`; handler reads `fieldId`/`field_id` and `action` | none |
| `check_rotation` | `src/farmbench/tools/registry/housing.ts#housingToolEntries` (order 81.7) | `M/A/E`, livestock | Generated schema carries `action`, `paddock_id`, `herd_id`, `days`, `tMinC`; handler reads `paddockId`/`paddock_id` | none |
| `get_lease_status` | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (order 29.6) | `*`, leases | Generated schema carries `lease_id`/`leaseId`; handler reads both plus agreement seams | none |

All five are assembled in `src/farmbench/tools/registry.ts#TOOL_REGISTRY`
(line 844), with duplicate names rejected at construction (line 912),
`providerVisibleTools` (968) admitting all non-placeholder/non-`agentSafe:false`
entries, and `availableToolsForState` (1054) applying phase and domain gates.
None of these five is in `LIVESTOCK_ONLY_TOOLS` (registry.ts:1041), so all are
advertised even before a herd exists. **Source-verified.**

## Trace

| Gate | Evidence | Class | Result |
| --- | --- | --- | --- |
| Exposed | Exactly one entry per name in `TOOL_REGISTRY`; `TOOL_BY_NAME` throws on duplicates | source-verified | Pass |
| Reachable | Phase `*` for reads, `M/A/E` for the two field/paddock reads; no `available`/`prerequisite` gate on any of them | source-verified | Pass |
| Executed | `get_herd_status` → `invokeE2` live reader; `get_field_status` → `fieldList`/`waterBudgetFor`; `manage_pasture status` reads persisted `field.pastureAcres`/`forageKgHa`; `check_rotation` → `grazing.ts#rotationGate`; `get_lease_status` → `pendingLeaseSettlements` | source-verified | Pass |
| Effective | Discloses exactly the persisted seams that settlement reads — no caller label is trusted | source-verified | Pass |
| Observable / recoverable | `check_rotation` returns `FENCE_DOWN`, `WATER_FROZEN` or `PASTURE_REST_REQUIRED` with `restDaysShort`; `manage_pasture status` returns `UNKNOWN_FIELD`; `get_lease_status` returns `UNKNOWN_LEASE` | source-verified | Pass |
| Settled / durable | Read-only; no state or ledger mutation | source-verified | Pass |
| Repeatable / economical | Idempotent reads; phase `*`/`M/A/E` availability repeats daily | source-verified | Pass |

## Evidence matrix

| Material claim | Exact source symbol | Class |
| --- | --- | --- |
| Herd condition, reserves, care and withdrawal visible | `foundation.ts#foundationToolEntries` `get_herd_status`; `engine/observe-views.ts#herdDetailView`/`#herdWithdrawalClocks` | source-verified |
| Field acres, forage, zones, water visible | `observability.ts#getFieldStatus`; `engine/observe.ts#buildObservation` | source-verified |
| Pasture acres and standing forage visible before grazing | `field-work.ts#fieldWorkToolEntries` `manage_pasture` `action === 'status'` (lines 1525–1537) | source-verified |
| Rotation readiness, fence, water freeze and residual visible | `observe-views.ts#paddockCleanReadout` (866–943) → `rotationGate` (`grazing.ts#rotationGate` 474) | source-verified |
| Lease structure, rent, installments and due days visible | `leases.ts#get_lease_status` (1894–1955), `lease-engine.ts#pendingLeaseSettlements` | source-verified |
| Stocking density / overstock readouts visible | `observe-views.ts#pastureStockingReadouts` (945–991) and `buildObservationTail` `graze`/`stocking`/`pastureAcres` (1039–1068) | source-verified |
| Registration/visibility authority | `tools/registry.ts#TOOL_REGISTRY` 844, `#providerVisibleTools` 968, `#availableToolsForState` 1054 | source-verified |

## Note on committed artifacts

`src/farmbench/tools/input-schema-fallbacks.json` lists rotation/paddock keys for
some tools but not others; it is a **committed-artifact** only. The live provider
schema is built at module load by `registry.ts#fallbackInputSchema` from
`input-schema-fallbacks.ts#fallbackArgKeysFor`, which adds `COMMON_TOOL_ARG_KEYS`
(including `paddockId`, `paddock_id`, `toPaddockId`, `to_paddock_id`, `days` via
`V4_HANDLER_ARG_KEYS`) to every generated tool, then narrows by description words
(`registry.ts#mutationToolArgKeys`). All five tools above remain expressible in
the live schema. No schema finding is raised here.

No findings unique to this stage. The persona can ground itself before grazing.
(Helper-level disclosure gaps found while tracing the later stages are recorded
as PG-02, PG-06 and PG-07.)
