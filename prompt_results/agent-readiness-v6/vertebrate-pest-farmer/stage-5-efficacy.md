# Stage 5 - Efficacy (decay, stage-weighted damage, quality, harvest)

Verdict: **Fully functional** (suppression direction), with the hidden-pressure caveat from stage 2. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Efficacy is consumed through agronomy, not a separate tool. |
| Reachable | pass | Requires an installed control and a planted vulnerable crop. |
| Executed | pass | `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` sums species pressure × `damagePerAnimalDay` × remaining damage only inside `wildlifeVulnerableOnDay`, capped by `MAX_WILDLIFE_DAMAGE_SHARE`; `wildlifeDamageRemainingForSpecies` is reduced by controls. |
| Effective | pass | `src/farmbench/engine/agronomy.ts#fieldPestQuality` consumes the factor into crop quality and harvest. A control only reduces remaining damage: with no seam there is no damage, and damage never becomes negative (factor >= 1 - cap).
| Observable / recoverable | pass | Alerts report high pressure and stale observations.
| Settled / durable | pass | Controls and observations persist; efficacy is decayed from the install date.
| Repeatable / economical | pass | Re-install extends protection.

## Trace

- Engine: `wildlifeFieldFactor`, `wildlifeDamageRemainingForSpecies`, `controlEfficacy`, `wildlifeVulnerableOnDay`, `fieldPestQuality`.
- Persisted state: `field.wildlife`.
- Ledger/NAV: yield/quality.
- Exact symbols as above.

## Notes

No defect found in the efficacy direction; the seam-activation issue is stage 2.
