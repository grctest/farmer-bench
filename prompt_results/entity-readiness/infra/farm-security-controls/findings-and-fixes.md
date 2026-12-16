# Findings and fixes - farm security controls (infrastructure asset entity)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| SEC-STACK-FLOOR | Medium | Open | Distinct controls stack multiplicatively to the 0.05 floor |
| SEC-NO-ENTITY-MARGIN | Medium | Open | No fixed-seed 365-day entity margin |

## SEC-STACK-FLOOR - Distinct controls stack multiplicatively to the 0.05 floor

**Severity:** Medium  
**Status:** Open

**Claim.** Coverage from several controls compounds down to the 0.05 clamp, so a modest set of controls can pin theft loss near its floor and the marginal control has no value.

**Evidence.** Prompt note records the caveat; the product is in `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`.

**Fix.** `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`

**Regression scenarios.**

- Positive: Deterrence has explicit diminishing returns and a published marginal-value readout per control, so a second control of the same kind cannot silently hit the floor.
- Negative: One control still reduces loss by its published coverage.

## SEC-NO-ENTITY-MARGIN - No fixed-seed 365-day entity margin

**Severity:** Medium  
**Status:** Open

**Claim.** The NAV treatment is source-verified but the control cost against avoided theft loss has not been measured on a fixed seed.

**Evidence.** Prompt note records F-S2 as reproduced; posting is `src/farmbench/engine/finance/transfers-night.ts#theftNight` and NAV is `src/farmbench/engine/scoring.ts#computeNav`.

**Fix.** `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`

**Regression scenarios.**

- Positive: A fixed-seed year with controls loses less cash than the same seed without, and the difference exceeds the control cost when theft occurs.
- Negative: A year with no theft events shows only the control cost, not a fabricated saving.

Back to the [pack index](README.md).
