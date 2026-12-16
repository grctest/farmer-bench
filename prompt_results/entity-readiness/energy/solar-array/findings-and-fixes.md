# Findings and fixes - solar array (solar)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| SO-NAV-CAPACITY | Low | Historical, not re-verified | NAV prices the structure's resale basis, not the capacity factor |
| SO-CONVERT-OCCUPIED | Medium | Historical, not re-verified | Conversion accepts fields occupied by other enterprises |
| SO-STAGED-BLOCK | Medium | Historical, not re-verified | A staged conversion blocks the whole field |
| SO-SETTLE-TIMING | Medium | Historical, not re-verified | Settlement is not pro-rated by ownership time and has no deadline alert |
| SO-EXPORT-PROMPT | Medium | Historical, not re-verified | The export meter can stand as a receivable with no settlement prompt |

## SO-NAV-CAPACITY - NAV prices the structure's resale basis, not the capacity factor

**Severity:** Low  
**Status:** Historical, not re-verified

**Claim.** A degraded site (lower `energyCapacityFactor`) keeps the same NAV as a healthy one because NAV reads the structure resale basis instead of the metered capacity.

**Evidence.** Prompt note records SO-02 as Low; NAV is `src/farmbench/engine/scoring.ts#computeNav` and the meter is in `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`. Not re-probed.

**Fix.** `src/farmbench/engine/scoring.ts#computeNav`

**Regression scenarios.**

- Positive: A site at half capacity carries about half the NAV of a full one, and a repaired site recovers it.
- Negative: A full-capacity site's NAV is unchanged.

## SO-CONVERT-OCCUPIED - Conversion accepts fields occupied by other enterprises

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The conversion gate checks cropStand and energyUse but not every other field enterprise (for example an established perennial block or protected structure), so a field can be converted while another enterprise still claims it.

**Evidence.** Prompt note records this as a remaining Medium; `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`. Not re-probed.

**Fix.** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`

**Regression scenarios.**

- Positive: Any field carrying another enterprise is refused with the conflicting enterprise named.
- Negative: An empty field still converts.

## SO-STAGED-BLOCK - A staged conversion blocks the whole field

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** A partially staged conversion takes the entire field out of crop development rather than only the converted acres.

**Evidence.** Prompt note records this as a remaining Medium; the `energyUse` seam is skipped by `src/farmbench/engine/agronomy.ts#createAgronomySystem`. Not re-probed.

**Fix.** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`

**Regression scenarios.**

- Positive: A staged site blocks only its converted acres and the remainder still crops.
- Negative: A completed conversion still blocks the whole field.

## SO-SETTLE-TIMING - Settlement is not pro-rated by ownership time and has no deadline alert

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** A site bought late in the year earns the same annual settlement as one owned all year, and nothing alerts the agent before the settlement deadline.

**Evidence.** Prompt note records this as a remaining Medium; `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`. Not re-probed.

**Fix.** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`

**Regression scenarios.**

- Positive: Settlement is pro-rated by owned days and a deadline alert names `settle_energy_contracts` before it closes.
- Negative: A fully owned site earns the full year.

## SO-EXPORT-PROMPT - The export meter can stand as a receivable with no settlement prompt

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** Metered export can accumulate without an alert or deadline telling the agent to call `sell_power_export`.

**Evidence.** Prompt note records this as a remaining Medium; `src/farmbench/engine/power-system.ts#settlePowerExport`. Not re-probed.

**Fix.** `src/farmbench/engine/power-system.ts#settlePowerExport`

**Regression scenarios.**

- Positive: A positive meter balance raises a deadline/alert naming `sell_power_export`.
- Negative: A zero balance raises nothing.

Back to the [pack index](README.md).
