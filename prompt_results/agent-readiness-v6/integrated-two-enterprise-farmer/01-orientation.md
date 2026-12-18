# Stage 1 - Orientation

**Audit header:** seed `1` (designated) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · persona: beef cow-calf + alfalfa/cover forage · source-only, runtime **not re-probed**.

## What the agent must be able to see before starting

At the canonical opening the farm has one 40-acre leased field (`F-001`), a 60-head layer herd
(`H-001`), a starting fleet with tractors/planter/combine/truck/sprayer, a barn, machine shed,
grain bin, fuel tank, water system and fencing, and 10,000,000 cents of cash
(`src/farmbench/engine/scenario.ts#buildStartingState`). There is **no cattle herd, no housing, no
paddock and no mower/baler** - the cattle + forage enterprise must be acquired in-season. That is a
material setup burden but every step has a registered tool (`buy_livestock`, `create_housing`,
`establish_paddock`, `assign_pasture`, `buy_machine`).

## Evidence matrix

| Step | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Read fields | `get_field_status` (read-only; fallback keys: ids, cursor, limit) | exactly one entry, `observe` domain, phase `*`, `readOnly:true` | `getFieldStatus` | none | none | reads `state.fields`, zones, soil | field decision projection incl. water service and lime | none (read) | `src/farmbench/tools/registry/observability.ts#getFieldStatus` | source-verified |
| Read herds | `get_herd_status` (`herd_id`, `detail`, `cursor`, `limit`) | one entry, foundation group, phase `*` | foundation `invokeE2` projection | none | none | reads `state.livestock` | care ages, neglect, withdrawal from `care.ts#careStatus` | none (read) | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` | source-verified |
| Read apiary (out of persona) | `get_apiary_quality` | one entry, foundation group, phase `*` | projection | none | none | reads apiary | siting/forage/bloom/mite/winter risk | none | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` | source-verified |
| Profit levers | `get_profit_levers` (`focus` optional) | one entry, phase `*` | `profitLeversToolEntries` | none | none | reads `PROFIT_OPPORTUNITIES` availability | lever list with `requires` | none | `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` | source-verified |
| Observation | `get_observation` | one entry, `observe`, phase `*` | `observeToolEntries` | none | none | reads settled state only | alerts, deadlines, notices, `pendingInputs`, chances | none | `src/farmbench/tools/registry/observe.ts#observeToolEntries` | source-verified |
| Capacity | `get_action_capacity` | one entry, `scheduler`, phase `*` | `schedulerToolEntries` | none | reads the same budget `createSchedulerSystem` dispatches against | reads crew/fleet/wellbeing | paused orders and predicted clear ticks | none | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | source-verified |
| Active domains | computed from state, not a tool | `farm` always; `livestock` on non-empty herd; `apiary`+`bees` on colonies; `machinery` on fleet; `storage` on structures; `manure` only after an MMP is filed; `aquaculture` on ponds | `activeDomains` | none | called by `hasDomain` gates | domain-capability guard rejects enabled-but-absent domains | capability report | none | `src/farmbench/engine/active-domains.ts#activeDomains` | source-verified |

## Gate assessment

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass (source) | Each orientation tool has exactly one registry entry (counted by name across `src/farmbench/tools`). |
| Reachable | Pass (source) | All are phase `*`; `get_herd_status` works because the opening has a layer herd; `get_apiary_quality` returns an empty read on the opening. No hidden state is needed. |
| Executed | Not verified | Read-only dispatch path only; no probe run. |
| Effective | Pass (source) | Reads are projections of persisted state; `buildObservation` is the single observation authority. |
| Observable / recoverable | Pass (source) | Every action named by an alert resolves through `enabling-tool-integrity.ts#validateRegisteredToolReference` once the registry installs names. |
| Settled / durable | N/A | No settlement in orientation. |
| Repeatable | N/A | Reads.

Shared capacity is visible before starting: `get_action_capacity` reports crew, machine, truck
slots, reserve hours, chore hours and owner hours from the same `capacityResourcesForState` /
`resolveOverheadReserveHours` pair the scheduler uses (`scheduler/index.ts#createSchedulerSystem`),
so the orientation read cannot disagree with dispatch.

## Notes

- The opening domain set is `farm`, `livestock`, `machinery`, `storage` - **not** `manure` (no MMP)
  and not `apiary`. Cattle can be bought immediately (a herd exists, so the livestock domain is
  active). The `manure` domain is a capability-report entry only: `apply_manure` and
  `manage_manure` carry no `available`/`prerequisite` gate in their registry entries
  (`src/farmbench/tools/registry/manure.ts`, `.../manure-storage.ts`), so they are callable from the
  opening; the MMP status surfaces inside the handlers as `planRequired` rather than hiding the
  tool.
- No defect found in this stage.
