# Stage 3 — Ration and nutrition (guardian dog, rerun3)

Verified current: 0.5 kg cattle-grain/day and 4 L water are persisted; no `SPECIES_RATIONS`/growth entry, handled safely by `evaluateRation` (unknown species → completeness 1). Manure 0.5 kg/day persisted. Verdict: mostly functional (GD-04).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Ration/water/manure rates | `animals.json#guardian_dog` (0.5 kg, 4 L, 0.5 kg manure) | source-verified | pass |
| No ration table, fails safe | `livestock-ration.ts#evaluateRation` (unknown species → completeness 1, no mint) | source-verified | pass |
| No growth curve | `livestock-growth.ts#SPECIES_GROWTH_CURVES` has no entry | source-verified | pass |
| Dedicated health/thermal model | absent | source-verified | GD-04 |

## Full trace

- **Tool/action:** `manage_livestock action:feed/water`.
- **Handler:** deducts persisted inventory; no feed minted for a species with no ration table.
- **Night:** generic reserves affect health; no crash on missing species entry.
- **Ledger:** feed cost posted; manure stocked.

## Findings / now-fixed

- GD-04 (Low): no dedicated working-dog health/thermal profile.
- Now-fixed: missing ration/growth entries fail safely rather than crashing or minting state.
