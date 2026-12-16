# Stage 4 - Housing and hygiene

## What works (source-verified)

- `checkBarnHygiene` charges real cash, records bedding and clean care, and writes a persisted predation patch (bedding 95%, seeded pest count, hygiene day). Refuses without cash.
- Night shelter: housing assignment is persisted, capacity is capped, and confined herds are exempt from fox takes (stage 3); free-range suffers predation but gains welfare/feed trade-offs (`HOUSING_GUIDE_MATRIX`).
- Guardian dogs: `guardianWalkReduction` is the cross-herd authority (0.55 ceiling, 30-day freshness, health floor), fed by the paid `perform_species_chore` walk.
- `manage_predation` installs controls (electric fence, etc.) that decay, with cost and target-only payback enforcement.

## Gaps for an agent

- Hygiene's pest count has no downstream consequence (same as the fly audit M1) (Medium).
- Guardian protection requires a registered species detail and a live dog; the readout does not say how many points of protection the dog currently provides (Low).

## Verdict

**Functional**: guarding and hygiene actions mutate state and reduce risk.
