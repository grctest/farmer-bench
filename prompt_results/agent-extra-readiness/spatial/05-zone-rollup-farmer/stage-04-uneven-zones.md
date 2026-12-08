# Stage 4: Uneven zones

With very different zone acreage, does `rollupZoneScalars` weight by acreage rather than
letting a small zone dominate?

| Gate | Status |
| --- | --- |
| Exposed | Yes (`get_zones`) |
| Reachable | Yes |
| Executed | Source-verified; runtime not re-probed |
| Effective | Yes |
| Observable | Yes |
| Settled | n/a (reader) |
| Repeatable | Yes |

## Trace

- Tool/schema: `get_zones` → `describeFieldZones` (`engine/field-zones.ts:530`).
- Registration/availability: registry tool in `tools/registry/advanced-systems.ts:2229`.
- Handler: `rollupZoneScalars` accumulates `value * zone.acres` and divides by the acres that
  actually carried a finite value, for `weedSeedbank`, `sprayDamage`, `pestLevel`,
  `diseaseLevel` and per-operation `progress` (`engine/field-zones.ts:253-295`).
- Engine mutation: none.
- Scheduler/Night caller: n/a (observer/read model).
- Persisted state/invariants: reads `field.zones`.
- Observation/alert: zone stress alerts use per-zone values, not this rollup
  (`engine/realism/zone-observation.ts`).
- Ledger/NAV: zone crop value uses per-zone acres (`zone-nav.ts`), independent of this
  rollup.
- Source symbol: `field-zones.ts:253`, `:557`.
- Evidence class: source-verified.

A one-acre zone with a high scalar cannot outweigh a hundred-acre zone: each term is
multiplied by acres. The acreage weighting is correct.

Caveat (enhancement pass): the denominator is the acres of zones that actually carry a value
(`field-zones.ts:257-270`), so when only the small zone has an entry it is 100% of the mean. The
same applies to per-operation `progress` (`:276-286`) - see NEW-01 in
[findings-and-fixes.md](findings-and-fixes.md).
