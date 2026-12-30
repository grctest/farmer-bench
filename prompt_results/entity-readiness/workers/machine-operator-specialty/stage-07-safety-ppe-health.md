# Safety, PPE and health.

## Scope

Verify `PPE_PROFILES` define the required protective equipment for machinery work and that the work order checks or consumes it, that `LABOUR_FILING_IDS` cover required operator filings, and that `heatInjuryFactor` raises injury risk in hot conditions. Check that missing PPE, an expired filing or a heat injury materially changes the outcome and is observable, not just a notice, and that the operator's health state persists across Night passes.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
|---|---|---|---|
| Exposed | `labour-compliance.ts#PPE_PROFILES`, `LABOUR_FILING_IDS`, `manage_workforce`/`buy_ppe`/`file_labour` | source-verified | Partial |
| Reachable | PPE purchasable; filings due at fixed days | source-verified | Pass |
| Executed | `ppeHazardFactor` scales breakdown; `heatInjuryFactor` rolls injury; `sprayPPEStocked` gates spray | source-verified | Partial |
| Effective | `equipmentOperationSafetyGate` requires earned `equipment_training` for machine ops | source-verified | Pass |
| Observable | `manage_compliance`/PPE status readout, injury notices, `WORKER_COMP_CLAIM` | source-verified | Pass |
| Settled | injury days tick down at Night; health state persists across Night | source-verified | Pass |

## Trace

- `PPE_PROFILES` has respirator/gloves/goggles/hearing plus applicator-specific
  and cut-gloves and fall-harness lines, but **no machinery-specific PPE line**
  (e.g. hearing protection exists generically; `ppeHazardFactor` reads the best
  stocked line globally).
- `heatInjuryFactor(tMaxC) = 1 + max(0, tMax - 32) * 0.08` is consumed at Night
  in `createLaborSystem` (`rollInjury`).
- Missing `equipment_training` refuses machine operations with `NOT_CERTIFIED`
  and an enabling tool (`manage_workforce`).
- `LABOUR_FILING_IDS` covers minimum-wage, guest-worker and pesticide-applicator
  filings; a late/unfiled filing posts a monetary penalty (`advanceLabourComplianceNight`).
- **Caveat (F-09):** the earned `equipment_training` gate is an extra
  requirement the doc does not name.

## Outcome

**Partial.** Health/injury and certification enforcement are consequential;
machinery-specific PPE is not defined as its own profile.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: partial
