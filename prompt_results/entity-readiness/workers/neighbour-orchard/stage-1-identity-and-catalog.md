# Stage 1 — Identity and catalog

**Verdict: Fully functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| 45 acres pumpkin, 1.2 km east, `sensitive_crop: true` | `src/farmbench/catalog/data/community/neighbours.json:17-27` | source-verified |
| Unique-id validation | `src/farmbench/catalog/community.ts:39-71` | source-verified |
| `createNeighbourState` persists standing/flags | `src/farmbench/engine/community.ts:189-219` | source-verified |
| `neighbour:<id>` reputation seeded | `src/farmbench/engine/scenario.ts:589-593` | source-verified |
| `COUNTERPARTY`/`recordCommunityReputation` resolve | `src/farmbench/engine/reputation.ts:18-42,341-348` | source-verified |

## Complete trace

- Catalog loads once with unique ids/non-empty names; neighbour persisted into `state.neighbours`; scenario seeds `neighbour:neighbour-orchard` at 50.
- State is persisted, not a display constant; no missing symbol.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Catalog record/key exists with documented attributes — yes. State persisted — yes.

## Findings raised here

- None beyond `findings-and-fixes.md`.
