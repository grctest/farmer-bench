# Findings and fixes - controlled drainage outlet (infrastructure asset entity)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| CD-NO-COMPARISON | Medium | Open | No fixed-seed controlled-vs-free comparison |

## CD-NO-COMPARISON - No fixed-seed controlled-vs-free comparison

**Severity:** Medium  
**Status:** Open

**Claim.** The benefit of retaining water (yield, work windows) versus the cost (delayed field access, leaching) has no paired fixed-seed evidence.

**Evidence.** Prompt note records F-D2; the authorities are `src/farmbench/engine/water-operations.ts#controlledDrainageRetention` and `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor`.

**Fix.** `src/farmbench/engine/water-operations.ts#controlledDrainageRetention`

**Regression scenarios.**

- Positive: A paired seed shows controlled mode retaining water without a net yield loss, or shows the loss clearly.
- Negative: With no tile or no rain the paired arms are identical.

Back to the [pack index](README.md).
