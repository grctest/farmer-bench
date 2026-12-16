# Findings and fixes - robotic milker (robotic_milker)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| RM-STAMP-ONLY | Medium | Historical, not re-verified | Automation effect is a milking stamp, not a milk-production change |
| RM-UNSERVED-HERDS | Medium | Historical, not re-verified | autoMilking stamps dry and zero-head herds and always reports work |

## RM-STAMP-ONLY - Automation effect is a milking stamp, not a milk-production change

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The robotic milker stamps the milking clock but does not itself produce or collect milk, so its 18M capital is justified only by the stamp and the parlor gate it satisfies.

**Evidence.** Prompt note records RM-02 as open; effect branch in `src/farmbench/engine/automation-effects.ts#applyAutomationEffect`, milk authority in `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`. Not re-probed.

**Fix.** `src/farmbench/engine/automation-effects.ts#applyAutomationEffect`

**Regression scenarios.**

- Positive: A bound, powered milker advances a persisted milking outcome that the collect path then settles, and the two agree.
- Negative: A milker on a dry herd still mints nothing.

## RM-UNSERVED-HERDS - autoMilking stamps dry and zero-head herds and always reports work

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The effect stamps herds that are dry or have zero head and reports a successful execution, so an unserved enterprise looks served.

**Evidence.** Prompt note records RM-03/RM-M1; stamping is in `src/farmbench/engine/automation-effects.ts#applyAutomationEffect`. Not re-probed.

**Fix.** `src/farmbench/engine/automation-effects.ts#applyAutomationEffect`

**Regression scenarios.**

- Positive: A dry or zero-head herd returns a specific no-op code and the asset does not consume condition for it.
- Negative: A lactating herd still stamps and wears normally.

Back to the [pack index](README.md).
