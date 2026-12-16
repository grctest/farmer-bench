# Findings and fixes - biogas digester (digester)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| BG-FEEDSTOCK-FREE | Medium | Historical, not re-verified | Flat biogas payment survives feedstock loss |
| BG-NAV-DELTA | Medium | Historical, not re-verified | Advertised digesterNavDeltaCents disagrees with computeNav |
| BG-DIGESTATE-GATES | Medium | Historical, not re-verified | Digestate application bypasses manure setback and winter gates |
| BG-DEADLINE-STATUS | Low | Historical, not re-verified | Settlement deadline and status items are thin |

## BG-FEEDSTOCK-FREE - Flat biogas payment survives feedstock loss

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** `settleBiogasRevenue` never re-checks the head gate, so a herd sold below 100 head still collects the full flat payment.

**Evidence.** Prompt note records this as a remaining Medium; `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue`. Not re-probed.

**Fix.** `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue`

**Regression scenarios.**

- Positive: Settlement below the head gate pays a reduced or zero amount with a specific reason.
- Negative: A herd above 100 head still collects the full flat amount once.

## BG-NAV-DELTA - Advertised digesterNavDeltaCents disagrees with computeNav

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The status NAV delta and `computeNav` disagree, so the agent sees a value the score does not use.

**Evidence.** Prompt note records this as a remaining Medium; `src/farmbench/engine/diversified-enterprises.ts#digesterNavDeltaCents`. Not re-probed.

**Fix.** `src/farmbench/engine/diversified-enterprises.ts#digesterNavDeltaCents`

**Regression scenarios.**

- Positive: The published delta equals the difference `computeNav` records for the same state.
- Negative: Removing the digester removes exactly the published delta.

## BG-DIGESTATE-GATES - Digestate application bypasses manure setback and winter gates

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** `applyDigestate` writes nutrients without the manure setback/winter-ban checks, so digestate can be applied where manure could not.

**Evidence.** Prompt note records this as a remaining Medium; `src/farmbench/engine/diversified-enterprises.ts#applyDigestate` versus `src/farmbench/engine/manure-application.ts#manureSetbackCheck`. Not re-probed.

**Fix.** `src/farmbench/engine/diversified-enterprises.ts#applyDigestate`

**Regression scenarios.**

- Positive: Digestate goes through the same setback and winter assessment as manure and a breach is recorded.
- Negative: A lawful application still applies its nutrient credit once.

## BG-DEADLINE-STATUS - Settlement deadline and status items are thin

**Severity:** Low  
**Status:** Historical, not re-verified

**Claim.** There is no deadline alert before the settlement window and the status omits some of the fields a planner needs.

**Evidence.** Prompt note records Low settlement-deadline and status items; `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`. Not re-probed.

**Fix.** `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`

**Regression scenarios.**

- Positive: A deadline alert names `settle_biogas_revenue` before the window closes.
- Negative: A settled year raises no alert.

Back to the [pack index](README.md).
