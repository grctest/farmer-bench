# Stage 2 — Housing and siting (guardian dog, rerun3)

Verified current: yard housing is persisted; the cap exists (GD-03); outdoor exposure reaches welfare and `guardianWalkReduction` fails closed on poor siting. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Yard housing persisted | buy handler siting flags; `herd.housing` | source-verified | pass |
| No-cap premise | `HERD_HOUSING_CAPS.guardian_dog=4` | source-verified | GD-03 |
| Outdoor exposure in welfare | `livestock-welfare.ts#herdWelfare` | source-verified | pass |
| Siting in efficacy | `species-husbandry.ts#guardianWalkReduction` fail-closed on poor yard | source-verified | pass |

## Full trace

- **Tool/action:** `buy_livestock` with yard siting; `manage_livestock action:shelter`.
- **Handler:** persists yard/shelter/water/containment flags; no caller siting label accepted by risk.
- **Night:** `guardianWalkReduction` derives effect from persisted walk, health and yard.
- **Observation:** welfare exposure in `buildObservation`.

## Findings / now-fixed

- GD-03 (Medium): cap is 4, handled safely (no implicit unlimited cap, no crash).
- Now-fixed: no missing-housing crash; outdoor exposure is consequential.
