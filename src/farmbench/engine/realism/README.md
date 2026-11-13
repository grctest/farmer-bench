# Realism-gated and realism-data readers

Every module here is a pure reader whose output is empty (or null) on
`standard` runs: no zones, no cohorts/individuals, no grid. That is the
legacy-identical contract — `standard` NAV, hashes, and observations are
bit-identical with this code present or absent.

| Module                                       | Owns                                                                                                                  |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| [zone-nav.ts](./zone-nav.ts)                 | Per-zone crop valuation (`zoneCropValues`); null when a field has no zone stands. Scoring falls back to field stands. |
| [zone-observation.ts](./zone-observation.ts) | Additive zone slices for work-order observations, briefing deltas with cause chains, quiet-day wake triggers.         |

Conventions: never branch on the ruleset string here — branch on data
presence (zone stands, cohorts, grids). Wake helpers consumed by
`tools/registry/clock.ts` are re-exported through `engine/observe.ts` for
backward compatibility; new code imports `engine/realism/*` directly.
Covered by `tests/unit/engine/realism-legacy.test.ts`.
