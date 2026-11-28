# Stage 1 — Identity and catalog

**Verdict: Fully functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Town, 2.5 km south, standing 50 | `src/farmbench/catalog/data/community/neighbours.json:51-60` | source-verified |
| `DONATION_COUNTERPARTY_KINDS` member | `src/farmbench/engine/community.ts:88-91` | source-verified |
| Unique-id validation | `src/farmbench/catalog/community.ts:39-71` | source-verified |
| `createNeighbourState` persists state | `src/farmbench/engine/community.ts:189-219` | source-verified |
| `neighbour:<id>` reputation seeded | `src/farmbench/engine/scenario.ts:589-593` | source-verified |

## Complete trace

- Catalog loads once; neighbour persisted with `kind: town`, `distanceKm: 2.5`, `bearing: south`; scenario seeds `neighbour:neighbour-town` at 50.
- `DONATION_COUNTERPARTY_KINDS` includes `town`; `counterpartyKindForNeighbour` returns `community`.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Catalog record/key exists with documented attributes — yes. State persisted — yes.

## Findings raised here

- None beyond `findings-and-fixes.md`.
