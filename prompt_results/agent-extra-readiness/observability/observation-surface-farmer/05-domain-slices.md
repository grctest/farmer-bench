# Stage 5 — Domain slices

**Question:** do all active domains have an observation slice, or do some never
appear?

**Verdict:** every domain that `activeDomains` reports has at least one
matching slice. The domain list itself is a narrow tool-prerequisite inventory,
not an enterprise inventory (OBS-14).

## Contract

- `lat.md/state-model.md#Active domains`: "`farm` is always active. Livestock
  activates on a non-empty herd, apiary and `bees` on colonies, machinery on
  the machine list, storage on structures, manure on a filed MMP's
  `initialFiledAt`, and aquaculture on pond count."
- `lat.md/state-model.md#Active domains`: `domainCapabilityMap` reports both
  `enabled` and `present`, because "legacy state legitimately omits a seam, but
  a domain claiming to be enabled without the state that proves it is an
  error."

## Live chain

`src/farmbench/engine/active-domains.ts#activeDomains` →
`hasDomain` (tool prerequisites) and
`src/farmbench/engine/observe.ts#buildObservation` (`domains: activeDomains(state)`,
`capabilities: domainCapabilityMap(state)`) → `get_observation` /
`cachedObservation`.

## Domain → slice map

| Domain | Activation (`activeDomains`) | Observation slice(s) | Verdict |
| --- | --- | --- | --- |
| `farm` | always | all base slices (`fields`, `finance`, `workOrders`, `weather`, …) | Covered |
| `livestock` | `state.livestock.length > 0` | `herds`, `readiness.herdCare`, `parlourCrew`, `speciesChoreView`, `poultryNextActions` | Covered but readiness lossy (OBS-02) |
| `apiary` | `state.apiary.length > 0` | `apiary` (gated by the same condition) | Covered |
| `bees` | same as apiary | `apiary` (no capability row) | Covered |
| `machinery` | `machinery.machines.length > 0` | `infrastructure.machines`, `capacity`, `v6.fuel` | Covered |
| `storage` | `structures.length > 0` | `storage` (always present, `active` flag), `infrastructure.structures` | Covered |
| `manure` | MMP `initialFiledAt` defined | `manureReadiness` (only when plan/storage/records exist) | Covered |
| `aquaculture` | ponds > 0 | `ponds` (whenever the aquaculture seam exists) | Covered |

`capabilities` has rows for `livestock`, `apiary`, `machinery`, `storage`,
`manure`, `aquaculture` and `extendedSystems`; it has no `farm` or `bees` row.

## What works

- No domain is active without a slice: the activation predicates are state
  presence, and the slice gates are the same or weaker (for example `ponds`
  appears even for an empty pond list, and `storage` always appears with
  `active: false`).
- `assertDomainCapabilities` enforces enabled ⇒ present, and it is called from
  run creation, so a misconfigured seam fails before the first observation.

## What is broken or missing

### OBS-14 (Low) — `domains`/`capabilities` are not an enterprise inventory

`activeDomains` can return only eight names. Many enterprises with real state
are absent: information network, co-op, value-added lines/batches, greenhouse,
perennial blocks, power/energy sites, security controls, water operations,
automation assets, sprayer hygiene, farm plan, market rhythm, diversified
enterprises and certification records. An agent that reads `domains` as "what
is running on this farm" will under-count its own operation.

**Fix:** either rename the projected fields to make the tool-prerequisite scope
explicit (`toolDomains`, `toolDomainCapabilities`) or extend the inventory with
state-presence rows for the missing enterprises, keeping the prerequisite list
separate so `availableToolsForState` does not change.

### OBS-02 (High) / OBS-09 (Medium) cross-references

The livestock domain's readiness slices are the ones carrying the herd-care and
crew gaps; see stage 3.

## Seeded opening (static)

At the opening (`src/farmbench/engine/scenario.ts`): livestock H-001 exists,
apiary is empty, four machines and several structures exist, no MMP is filed
and no ponds exist. So `domains` = `['farm', 'livestock', 'machinery',
'storage']`, and the apiary/manure/aquaculture slices are absent for the
correct reason. No probe was run.
