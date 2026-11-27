# Stage 1 — Identity and catalog

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `COUNTERPARTY` + `neighbour:<id>` reputation seed | `src/farmbench/engine/reputation.ts:18-42; src/farmbench/engine/scenario.ts:589-593` | source-verified |
| `createNeighbourState` persists standing/flags | `src/farmbench/engine/community.ts:188-219` | source-verified |
| `loadCommunityCatalog` unique-id validation | `src/farmbench/catalog/community.ts:9-71` | source-verified |
| `landlord-hansen`, 40 acres, named lessor behind `LeaseAgreement.landlordId` | `src/farmbench/catalog/data/community/landlords.json; src/farmbench/engine/scenario.ts:370-376` | source-verified |

## Complete trace

- Catalog loads once with unique-id/non-empty-name assertion (`catalog/community.ts:9-71`).
- Neighbours are created into `state.neighbours` with persisted standing/complaints (`createNeighbourState`).
- Scenario seeds `neighbour:<id>` reputation keys with all counterparties (`scenario.ts:589-593`).
- Evidence: source-verified; no runtime probe.

## §3 specific checks

- The catalog record/reputation key exists with the documented attributes (read directly from catalog JSON).
- State is persisted rather than a hard-coded display name.
- No missing symbol: `COUNTERPARTY`/`recordCommunityReputation` paths resolve.

## Findings raised here

- None beyond those in `findings-and-fixes.md`.
