# Stage 4 - Housing and hygiene

`checkBarnHygiene`, night shelter, and whether guarding actions mutate state.

## What works

- `checkBarnHygiene` (`predation.ts:789-824`) is a real paid mutation: it
  validates the herd and cash, posts the ledger entry, stamps bedding and clean
  care tasks, restores bedding to 95 and re-rolls pests from the seed.
- Night shelter is real: `move_herd`/housing tools change housing, and
  `applyFoxRaid` (`livestock-tick-helpers.ts:32-78`) only takes ranging poultry,
  so confined or predator-proofed stock is protected.
- Predator controls are priced installs (`installPredatorControl`,
  `predation.ts:703-753`), guardian dogs are bought as livestock and assigned
  through `assign_guardian`, and the protection effect is measured
  (`predationProtectionEffect`).
- Hygiene decays nightly (`advancePredationNight`, bedding -1.5, pests up on
  30% of nights to a cap of 8), so the care loop is live (`lat.md/livestock-systems.md#Predation and barn hygiene`).

## What is broken or missing

1. **Duplicate controls stack with no guard or removal path.**
   `installPredatorControl` (`predation.ts:703-753`) never checks whether the
   same `controlId` is already installed, and efficacy combines as
   `1 - (1 - e)^n` (`predation.ts:406-413`). Eight electric fences cost 280,000
   cents and drive reduction to ~99.98%; there is no uninstall action, and the
   eight-record cap then blocks other control types. Severity: Low.
2. **Hygiene credit is clamped out of disease risk** (stage 3).
3. **Night penning is a control, not a housing state.** `night_penning` is a
   paid control record that reduces risk; the actual `housing` field is
   separate, so an agent can pay for penning while the herd stays on range
   for other uses (fox raid checks `housing === 'range'`).
4. **No shelter status per herd in the observation** beyond the risk view's
   protection block.

## Fixes

- Reject a duplicate `controlId` with `ALREADY_INSTALLED` (charge nothing), or
  cap the combined reduction per control type; add a removal action.
- Apply the hygiene multiplier in disease risk (stage 3).
- Make night penning a housing flag or document that it is a risk-only control.
- Publish housing/shelter and predator-proofing per herd with the risk band.
