# Stage 6 — Lifecycle: none by design (guardian dog, rerun3)

Verified current: no breeding work order, gestation, litter, weaning or growth-stage action is exposed or silently accepted for `guardian_dog`; missing table entries fail safely. Verdict: fully functional (intentional absence enforced).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| No breeding window | `livestock-breeding.ts#BREEDING_WINDOWS` (no guardian key) | source-verified | pass |
| No growth curve | `livestock-growth.ts#SPECIES_GROWTH_CURVES` (no guardian key) | source-verified | pass |
| No reproduction action | tool registry has no guardian breeding action | source-verified | pass |

## Full trace

- **Tool/action:** none; attempted breeding is refused by species validation.
- **Handler:** no state created; no cash posted.
- **Observation:** no gestation/litter fields for the species.

## Findings / now-fixed

- No finding. The absence is intentional and enforced at source.
