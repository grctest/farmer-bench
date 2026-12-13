# Stage 2 - Scouting

Trace `scout_wildlife`: field aliases, standard scouting fee, noise bounds, bounded observations, and creation of the optional wildlife seam.

Verdict: **Partially functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | One registration: `src/farmbench/tools/registry/wildlife.ts:29-110`, domain `field_work`, phase `M/A/E`. | source-verified |
| Schema/aliases | Handler reads `fieldId|field_id` (`wildlife.ts:39`); fallback surface records both plus `noiseMultiplier` (`src/farmbench/tools/input-schema-fallbacks.json`). | source-verified |
| Reachable | Needs a real field and enough cash for `scoutingCostCents(acres)` (1,500 c + 25 c/ac from `src/farmbench/engine/scouting.ts`); insufficient cash returns `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'` (`wildlife.ts:49-58`). | source-verified |
| Executed | `wildlifeObservation` draws seeded pressure with bounded noise, then `recordWildlifeObservation` appends a capped record and creates the seam (`src/farmbench/engine/wildlife.ts:234-272`, `:779-833`); the fee is posted to `crop_protection`/`cash` after a successful record (`src/farmbench/tools/registry/wildlife.ts:75-96`). | source-verified |
| Effective | The recorded values are the noisy estimate, never the hidden draw; an all-zero draw stays exactly zero. | source-verified |
| Observable | Response returns `values`, `seamActive`, `damageModelActivated` and echoed `ignoredArgs` (`wildlife.ts:98-107`). | source-verified |
| Settled | Cash recomputed from the ledger (`accountBalanceCents(ledger,'cash')`, `wildlife.ts:92-95`). | source-verified |

## Trace

- Seam: `recordWildlifeObservation` writes `field.wildlife = { controls, observations: [...] }` only when the field already had a seam or the values are not all zero (`wildlife.ts:800-806`); the tool description states scouting activates the damage model (`wildlife.ts:36`).
- Noise: `wildlifeObservation` adds `(raw - 0.5) * 0.5 * clampedNoise` per species, clamped to [0,1], with `clampedNoise` in [0.5, 2] (`:250-271`). The tool hardcodes `noiseMultiplier = 1` (`registry/wildlife.ts:46`), so caller noise is echoed as ignored, not applied (W-03).
- Bounds: old records are filtered to the 30-day age bound and at most 12 records are retained (`:787-796`; constants `:142-148`).
- Dupes: the record id is `uniquePrefixedId('WS', taken)` over all fields (`:807-816`).
- Unplanted field: `wildlifePressure` returns zero for a non-host crop (`'fallow'`), so `recordWildlifeObservation` returns unchanged state while the tool still posts the scouting fee (W-05).

## Defects

- **W-01 (Medium)**: the scout activates hidden-pressure damage, and the hidden per-species pressure is never disclosed (see stage 5/6).
- **W-02 (Low)**: `recordWildlifeObservation` persists caller-supplied values without clamping, so the exported engine seam accepts negative, >1 or NaN pressures (`wildlife.ts:779-833`); the public tool happens to supply bounded values.
- **W-03 (Low)**: `noiseMultiplier` is admitted by the schema and surface but hardcoded to 1 and echoed in `ignoredArgs`.
- **W-05 (Low)**: scouting an unplanted field charges the fee but persists nothing.
