# Findings and fixes - power export meter (power_export_meter)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| PE-NAV-RECEIVABLE | Medium | Historical, not re-verified | The export receivable is not priced into NAV |
| PE-NO-PROMPT | Medium | Historical, not re-verified | No settlement prompt or deadline for metered export |

## PE-NAV-RECEIVABLE - The export receivable is not priced into NAV

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** Metered but unsettled export is an economic asset that scoring ignores until it is cashed.

**Evidence.** Prompt note records this as a remaining Medium; NAV is `src/farmbench/engine/scoring.ts#computeNav` and the meter is `src/farmbench/engine/power-system.ts#creditPowerExportMeter`. Not re-probed.

**Fix.** `src/farmbench/engine/scoring.ts#computeNav`

**Regression scenarios.**

- Positive: An unsettled meter balance appears in receivables NAV and disappears into cash when settled, once.
- Negative: A zero meter changes nothing.

## PE-NO-PROMPT - No settlement prompt or deadline for metered export

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** Nothing alerts the agent that export cash is waiting, so a standing export claim can never settle.

**Evidence.** Prompt note records this as a remaining Medium; `src/farmbench/engine/power-system.ts#settlePowerExport`. Not re-probed.

**Fix.** `src/farmbench/engine/power-system.ts#settlePowerExport`

**Regression scenarios.**

- Positive: A positive balance raises a deadline/alert naming `sell_power_export`.
- Negative: A settled or zero meter raises nothing.

Back to the [pack index](README.md).
