# Stage 1 — Identity and catalog

**Verdict: Fully functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Water body, 0.4 km south, `water_body: true` | `src/farmbench/catalog/data/community/neighbours.json:40-49` | source-verified |
| Unique-id validation | `src/farmbench/catalog/community.ts:39-71` | source-verified |
| `createNeighbourState` persists standing/flags | `src/farmbench/engine/community.ts:189-219` | source-verified |
| `neighbour:<id>` reputation seeded | `src/farmbench/engine/scenario.ts:589-593` | source-verified |

## Complete trace

- Catalog loads once with unique ids; neighbour persisted with `waterBody: true`; scenario seeds `neighbour:neighbour-creek` at 50.
- State persisted, not a hard-coded display name.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Catalog record/key exists with documented attributes — yes. State persisted — yes.

## Findings raised here

- None beyond `findings-and-fixes.md`.
