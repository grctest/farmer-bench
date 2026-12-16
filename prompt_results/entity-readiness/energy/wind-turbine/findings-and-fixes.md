# Findings and fixes - wind turbine site (wind)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| WI-CUBIC | Medium | Historical, not re-verified | Wind power uses a linear mean multiplier with no cubic curve |
| WI-NAV-CAPACITY | Low | Historical, not re-verified | NAV prices the resale basis, not the capacity factor, and shows no prospective regime |
| WI-CONVERT-OCCUPIED | Medium | Historical, not re-verified | Conversion accepts fields occupied by other enterprises |
| WI-STAGED-BLOCK | Medium | Historical, not re-verified | A staged conversion blocks the whole field |
| WI-SETTLE-TIMING | Medium | Historical, not re-verified | Settlement is not pro-rated by ownership time and has no deadline alert |
| WI-EXPORT-PROMPT | Medium | Historical, not re-verified | The export meter can stand as a receivable with no settlement prompt |

## WI-CUBIC - Wind power uses a linear mean multiplier with no cubic curve

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** Wind generation is linear in a mean seasonal multiplier rather than the cubic dependence of turbine power on wind speed, so the published per-acre revenue is not derived from the metered physics.

**Evidence.** Prompt note records this as a remaining Medium and that published wind economics exceed metered physics; generation is `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`. Not re-probed.

**Fix.** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`

**Regression scenarios.**

- Positive: Metered kWh follows a bounded cubic curve with cut-in and cut-out speeds, and the catalog revenue reconciles to it within a published tolerance.
- Negative: A calm day produces near-zero output while a rated day produces the rated output.

## WI-NAV-CAPACITY - NAV prices the resale basis, not the capacity factor, and shows no prospective regime

**Severity:** Low  
**Status:** Historical, not re-verified

**Claim.** A degraded site keeps its NAV and the agent sees no prospective regime multiplier before settlement.

**Evidence.** Prompt note records EN-WIN-07 as Low; NAV is `src/farmbench/engine/scoring.ts#computeNav`. Not re-probed.

**Fix.** `src/farmbench/engine/scoring.ts#computeNav`

**Regression scenarios.**

- Positive: NAV tracks the metered capacity factor and the status shows the current regime's multiplier.
- Negative: A healthy site's NAV is unchanged.

## WI-CONVERT-OCCUPIED - Conversion accepts fields occupied by other enterprises

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** Only cropStand and energyUse are checked, so another field enterprise can coexist with a converted site.

**Evidence.** Prompt note remaining Medium; `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`. Not re-probed.

**Fix.** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`

**Regression scenarios.**

- Positive: Any occupied field is refused naming the enterprise.
- Negative: An empty field still converts.

## WI-STAGED-BLOCK - A staged conversion blocks the whole field

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** A partial site takes the entire field out of crop development.

**Evidence.** Prompt note remaining Medium; `energyUse` is skipped by the agronomy system. Not re-probed.

**Fix.** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`

**Regression scenarios.**

- Positive: Only converted acres are blocked.
- Negative: A completed conversion still blocks the field.

## WI-SETTLE-TIMING - Settlement is not pro-rated by ownership time and has no deadline alert

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** Late-year ownership earns a full annual settlement and no alert precedes the deadline.

**Evidence.** Prompt note remaining Medium; `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`. Not re-probed.

**Fix.** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`

**Regression scenarios.**

- Positive: Settlement is pro-rated and a deadline alert names the tool.
- Negative: Full-year ownership earns the full amount.

## WI-EXPORT-PROMPT - The export meter can stand as a receivable with no settlement prompt

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** Metered export can accumulate without a prompt to sell it.

**Evidence.** Prompt note remaining Medium; `src/farmbench/engine/power-system.ts#settlePowerExport`. Not re-probed.

**Fix.** `src/farmbench/engine/power-system.ts#settlePowerExport`

**Regression scenarios.**

- Positive: A positive balance raises an alert naming `sell_power_export`.
- Negative: A zero balance raises nothing.

Back to the [pack index](README.md).
