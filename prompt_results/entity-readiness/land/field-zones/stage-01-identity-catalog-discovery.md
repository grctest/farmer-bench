# Stage 1 - Identity, catalog and discovery

**Stage question:** Is the entity exactly the per-field `zones` state (1-6 zones with soil and `yieldPotentialPct`), built and validated on an existing `FieldState`, and exposed by the readers?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| The entity is `field.zones`, `field.zoneSoils`, `field.zoneHistories` on `FieldState` | `src/farmbench/engine/state/field-state.ts` (`zones`, `zoneSoils`, `zoneHistories`, `zoneSpray` ~140-180) | source-verified | confirmed |
| Bounds: min 1, max 6, yield potential 0..200, acres tolerance 0.01 | `src/farmbench/engine/field-zones.ts#FIELD_ZONES_MIN` (31), `#FIELD_ZONES_MAX` (34), `#ZONE_YIELD_POTENTIAL_MIN/MAX` (36-38), `#ZONE_ACRES_TOLERANCE` (40) | source-verified | confirmed |
| `assertFieldZones` is the shared loader/invariant validator (ids, acres, slope, drainage class, yield, progress) | `#assertFieldZones` (72-171) | source-verified | confirmed |
| The per-tick invariant mirrors the same rules | `src/farmbench/engine/state/invariants-advanced-systems.ts#assertRealismContracts` (228-262) | source-verified | confirmed |
| Zone counts/acres are checked against the field, not the caller | `#assertFieldZones` (87-89, 166-170) | source-verified | confirmed |
| `get_field_status` exposes zone rows and `get_management_zones` is the paged reader | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (525, 551-559); `src/farmbench/tools/registry/advanced-systems.ts` (2585-2600) | source-verified | confirmed |
| Zone NAV reader and zone briefing alerts exist | `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` (20-73); `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` (40-58) | source-verified | confirmed |
| `RulesetId` is exactly `'realism_v1'`; the "standard bit-identical" requirement is historical | `src/farmbench/engine/state/advanced-systems-state.ts#RulesetId` (18); `README.md` "Single mode only" | source-verified | noted |

## Trace

`FieldState` → optional `zones[]` → `assertFieldZones` at catalog/scenario load and at each tick → `get_management_zones`/`get_field_status` read them → `zoneCropValues` prices zone stands.

## Gaps

- None. The prompt's `standard` ruleset comparison cannot be re-proved: the repository now ships a single `realism_v1` ruleset, so there is no alternate ruleset to compare hashes against. Absent zone keys still take legacy branches (`zonesOf` returns null), which is the remaining source-level guarantee.
