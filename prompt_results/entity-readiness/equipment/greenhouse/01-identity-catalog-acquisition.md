# 1. Identity, catalog and acquisition

The greenhouse is a **field seam** on `field.greenhouseClimate`, not a
structure asset. The separate protected-cultivation structures live in
`extendedSystems.protectedStructures` with a NAV row in `state.structures`.

## Public surface

| Gate | Evidence | Result |
|---|---|---|
| `manage_greenhouse` registered exactly once | `src/farmbench/tools/registry/greenhouse.ts:44` `greenhouseToolEntries`, imported at `src/farmbench/tools/registry.ts:139`; registry name count = 1 | pass (source-verified) |
| Correct domain/phase | `domain: 'field_work'`, `phase: 'M/A/E'` (`greenhouse.ts:46-48`) | pass |
| Provider-visible | `providerVisibleTools()` = `TOOL_REGISTRY` + aliases filtered by `isAgentAdmitted` (`registry.ts:1006`); no `placeholder`/`agentSafe:false` | pass |
| No shadow registration | `rg greenhouse src/farmbench/catalog` → none; no `greenhouse` machine/equipment entry; the only other surface is `build_protected_structure` (`crop-animal-expansion.ts:206`) | pass |
| Availability predicate | no `available`/`prerequisite` on the entry → available in morning/afternoon/evening on any state | pass |

## Acquisition path

- `enableGreenhouseClimate` (`greenhouse-climate.ts:113`) — `UNKNOWN_FIELD`
  when the field is missing, `PREREQUISITE` when
  `field.protectedStructure === undefined`, `ALREADY_CONTAINED` when the seam
  already exists. On success it persists
  `{mode:'closed', setpointC:18, humidityPct:70, targetHumidityPct:70,
  degreeHours:0, stickyCount:0, beneficialReleases:0, ...}` onto the field.
- `disableGreenhouseClimate` (`:149`) removes only `greenhouseClimate`; the
  purchased cover stays installed and NAV-bearing.
- Structures: `PROTECTED_STRUCTURES` (`protected-cultivation.ts:19`) publishes
  greenhouse/high_tunnel/nursery/cold_frame; `buildProtectedStructure` (`:267`)
  debits `structures`/cash, appends a `ProtectedStructureState`, a
  `state.structures` NAV row and sets `field.protectedStructure`.
- Distinct ids: `nextProtectedStructureId` (`:202`) scans live structures,
  installed seam records and every `PROTECTED-<year>-<seq>` ledger memo. A
  rebuild after sale gets a new id.
- Guards: `MAX_PROTECTED_STRUCTURES = 20`, `ALREADY_PROTECTED`,
  `FIELD_UNAVAILABLE` (fish pond), `FIELD_IS_ENERGY_SITE`,
  `INSUFFICIENT_FUNDS`.

## Trace

`manage_greenhouse action=enable` →
`registry/greenhouse.ts` invoke → `enableGreenhouseClimate` → `withClimate`
persists `field.greenhouseClimate` → observation `observe.ts:6117` publishes
the `greenhouse` block → `assertGreenhouseState`
(`invariants-extra.ts:1252`) requires an owning `protectedStructure`.

## Result

**Functional** (source-verified). No findings for this stage. Residual: the
seam can be enabled for free, but the entry predicate is `field_work`, so
`enable` on a field with no structure correctly fails with `PREREQUISITE`.
