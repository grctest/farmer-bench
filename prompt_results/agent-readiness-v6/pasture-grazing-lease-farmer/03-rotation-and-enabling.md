# Stage 3 — Rotation and enabling

**Persona:** grass renter.
**Evidence parameters:** seed `3` (declared, not executed), ruleset `realism_v1`,
opening `standard`, horizon 365 days / 1,460 ticks.
**Evidence classes used:** source-verified; no runtime probe.

## Scope

How a leased field becomes grazable, how paddocks are created by
`establish_paddock` or supplied by the opening scenario, and how the rest,
residual, fence, water and capacity gates are enforced with exact aliases. Tools
traced: `assign_pasture`, `manage_pasture action=assign`, `check_rotation`,
`rotate_pasture`, `graze_paddock`, `fence_check`, `heat_paddock_water`,
`establish_paddock` (plus the `move_herd` fence gate).

## Tool surface and schema

| Tool / action | Registration | Phase / domain | Handler reads (aliases) |
| --- | --- | --- | --- |
| `assign_pasture` | `housing.ts#housingToolEntries` order 82 (line 1320) | `M/A/E`, livestock | `fieldId`/`field_id`, `acres`/`pastureAcres`/`pasture_acres` |
| `manage_pasture action=assign` | `field-work.ts#fieldWorkToolEntries` order 24 (1507) | `M/A/E`, field_work | `action`, `fieldId`/`field_id`, `acres`; `acres=0` releases pasture |
| `check_rotation` | `housing.ts#housingToolEntries` order 81.7 (1142) | `M/A/E`, livestock | `paddockId`/`paddock_id`, `tMinC` (ignored in favour of seeded weather) |
| `rotate_pasture` | `housing.ts#housingToolEntries` order 81.6 (1129) | `M/A/E`, livestock | `herdId`/`herd_id`, `toPaddockId`/`to_paddock`/`paddockId`, `fromPaddockId`/`from_paddock`, `housingId` |
| `graze_paddock` | `housing.ts#housingToolEntries` order 81.8 (1295) | `M/A/E`, livestock | `paddockId`/`paddock_id`, `herdId`/`herd_id`, `days`, `tMinC` |
| `fence_check` | `housing.ts#housingToolEntries` order 81.5 (1117) | `M/A/E`, livestock | `paddockId`/`paddock_id`, `repair` |
| `heat_paddock_water` | `housing.ts#housingToolEntries` order 81.9 (1308) | `M/A/E`, livestock | `paddockId`/`paddock_id`, `waterHeated` |
| `establish_paddock` | `housing.ts#housingToolEntries` order 81.75 (1155) | `M/A/E`, livestock | `paddockId`/`id`, `acres`, `fieldId`/`field_id`, `residualCm`; `forageKgHa`/price keys ignored |
| `move_herd` | `housing.ts#housingToolEntries` order 81.4 (1105) | `M/A/E`, livestock | `herdId`/`herd_id`, `housingId`/`housing_id`, `paddockId`/`paddock_id` |

The live generated schema for each is produced at module load by
`registry.ts#fallbackInputSchema` → `input-schema-fallbacks.ts#fallbackArgKeysFor`
and narrowed by `registry.ts#mutationToolArgKeys`. `paddockId`, `paddock_id`,
`toPaddockId`, `to_paddock_id` and `days` are supplied by `COMMON_TOOL_ARG_KEYS`
via `V4_HANDLER_ARG_KEYS` (`input-schema-fallbacks.ts:952–962, 1120`), so the
provider can express every destination/paddock argument the handlers read.
**Source-verified**; the committed `input-schema-fallbacks.json` is dated evidence
only and is not relied on here.

## Trace

| Gate | Evidence | Class | Result |
| --- | --- | --- | --- |
| Exposed | One entry per name in `TOOL_REGISTRY`; aliases resolved through `TOOL_ARG_ALIASES` and `TOOL_NAME_ALIASES` | source-verified | Pass |
| Reachable | All are `M/A/E` livestock/field_work with no `prerequisite`; none is in `LIVESTOCK_ONLY_TOOLS`; `assign_pasture`/`establish_paddock` need a field, which `lease_pasture` materializes | source-verified | Pass |
| Executed | `assign_pasture` → `invokeAssignPasture` → `validatePastureAssignment`; `manage_pasture assign` → same shared validator; `rotate_pasture` → `checkRotation` + `grazePaddock` + `creditGrazedIntake` + `restHousingPaddock` for the vacated paddock; `graze_paddock` → `grazePaddock` with a location check and a 1–7 day clamp; `fence_check repair` posts a paid repair and stamps `fenceOk:true`; `establish_paddock` → `establishPaddockResult` | source-verified | Pass with PG-03, PG-06, PG-07 |
| Effective | A leased field gains `pastureAcres` and capped `forageKgHa`; an established paddock starts at `restDays = PADDOCK_REST_DAYS_REQUIRED (21)`; `grazePaddock` depletes forage, resets rest, degrades ceiling only on residual < 8 cm, raises parasite load; `rotate_pasture` rests the vacated paddock | source-verified | Pass |
| Observable / recoverable | `check_rotation` returns `FENCE_DOWN`, `WATER_FROZEN`, `PASTURE_REST_REQUIRED` with `restDaysShort`; `fence_check(repair:true)` is the recovery path; `assign_pasture` refusal names `repair_infrastructure_asset` when an asset fails; `manage_pasture` refusal names `assign_pasture` for a bare field | source-verified | Pass with PG-06 |
| Settled / durable | Paddock changes persist in `state.paddocks` (validated by `engine/housing.ts#validatePaddockState` on write paths), feed value credited through `creditGrazedIntake` (capped at nominal value); fence repair posts a balanced ledger entry | source-verified | Pass |
| Repeatable / economical | Two-field rotation with ≥21 rest days is reachable; no public `rest_paddock` action is invented — resting is Night-driven via `advancePaddocksNight` and the vacated-paddock leg of `rotate_pasture` | source-verified | Pass with PG-03 |

Caller `tMinC` is echoed as ignored (`rotate_pasture` lines 699–712,
`graze_paddock` uses `paddockTMinC` from seeded weather); a caller cannot relax
the water-freeze gate. A herd grazes at most the paddock it stands in
(`graze_paddock` checks `found.herd.paddockId !== paddockId` at 873–884), and
`grazedTodayToday` blocks a second bout per day (659–668). A bout is capped at
seven days in `graze_paddock` (source-verified).

## Evidence matrix

| Material claim | Exact source symbol | Class |
| --- | --- | --- |
| Shared pasture-assignment gate (acres, failed assets, crop/energy refusal) | `engine/housing.ts#validatePastureAssignment` 572–604 | source-verified |
| Failed asset kinds read | `engine/infrastructure-assets.ts#failedInfrastructureKinds` 1234–1245 | source-verified |
| Rotation gate: fence → water-freeze → 21-day rest | `engine/grazing.ts#rotationGate` 474–509, `#checkRotation` 512–536 | source-verified |
| Graze depletes forage, degrades ceiling, resets rest, raises parasites | `engine/grazing.ts#grazePaddock` 256–321, `RESIDUAL_MIN_CM` 70, `PADDOCK_REST_DAYS_REQUIRED` 68 | source-verified |
| Vacated paddock rests; destination restarts | `registry/housing.ts#invokeRotatePasture` 745–758 via `#restHousingPaddock` 202–233 | source-verified |
| Paddock creation, 64-record cap, duplicate-id refusal | `engine/housing.ts#establishPaddockResult` 515–555 | source-verified |
| Fence repair paid and stamped | `registry/housing.ts#invokeFenceCheck` 530–609 | source-verified |
| No invented `rest_paddock` tool/action | search over `src/farmbench/tools` found only the deprecated engine alias `grazing.ts#restPaddock` 381 | source-verified |

## Findings in this stage

### PG-03 (Medium, carried F3) — hard 64-paddock cap with no removal path

`engine/housing.ts#establishPaddockResult` (547–553) refuses a new paddock with
`{ ok:false, code:'RECORD_CAP_EXCEEDED', reason:'paddocks must be a bounded array
(<=64)' }` when `paddocks.length >= 64`; the 65th establishment is therefore
refused. `establishPaddock` (558–565) throws a `TypeError` on that result, but
the public `establish_paddock` tool calls `establishPaddockResult` directly
(`registry/housing.ts:1243`), so the agent sees `RECORD_CAP_EXCEEDED`, not the
`TypeError`. No public or engine removal/retirement path exists for paddocks
(search over `src/farmbench` found no remove/delete/retire verb). A grass renter
that rotates many small paddocks exhausts the inventory permanently within one
season. Re-verified at the current owner (`housing.ts`, not an older aggregate
file). See [findings-and-fixes.md](findings-and-fixes.md).

### PG-06 (Low, new) — pasture assignment refuses on any failed infrastructure kind

`validatePastureAssignment` (589–596) refuses with `PASTURE_ASSET_FAILED` when
`failedInfrastructureKinds(state, fieldId)` returns **any** failed asset on the
field. That helper (`infrastructure-assets.ts:1234–1245`) returns every failed
kind — wells, pumps, barns, grain bins, silos, generators, ditches, culverts —
whereas `lat.md/land-water.md#Farm utilities` states that failed fences/gates
refuse pasture assignment and failed wells/pumps gate irrigation, and
`infrastructureBlocksField` (1247) restricts *field work* blocking to drainage
kinds only. A failed pump or grain bin on an otherwise usable pasture therefore
blocks grazing assignment, contrary to the published split. See
[findings-and-fixes.md](findings-and-fixes.md).

### PG-07 (Low, new) — `graze_paddock` silently clamps caller `days`

`src/farmbench/tools/registry/housing.ts#invokeGrazePaddock` (843–920) reads
`requestedDays = numberArg(input, 'days', 1)` and clamps to
`Math.max(1, Math.min(7, ...))` (904–908). Unlike the same handler's ignored
`tMinC`, which is echoed in `ignoredArgs` (887–890, 900), the clamped `days`
value is not reported in the canonical `ignoredArgs` array (the success result
does carry both `requestedDays` and `days` at 960–961). An agent that relies on
`ignoredArgs` cannot see the clamp, contrary to the boundary policy in
`lat.md/tools.md#Tool contracts and perception`. See
[findings-and-fixes.md](findings-and-fixes.md).
