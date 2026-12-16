# Findings and fixes - The flower cooler (flower_cooler)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| FC2-FIXED-SETPOINTS | Low | Open | Holding setpoints are engine-fixed with no correction action |
| FC2-COST-ALWAYS | Low | Open | Operating cost posts for a failed or empty cooler |

## FC2-FIXED-SETPOINTS - Holding setpoints are engine-fixed with no correction action

**Severity:** Low  
**Status:** Open

**Claim.** The temperature/RH the cooler holds is engine-fixed; the agent can neither see a correction action nor choose a warmer/cheaper or cooler/better hold, so the cold-chain decision is not the agent's.

**Evidence.** Prompt note records FC-L2; `src/farmbench/tools/registry/storage.ts#holdFlowers` writes the setpoints and ignores caller values by design.

**Fix.** `src/farmbench/tools/registry/storage.ts#holdFlowers`

**Regression scenarios.**

- Positive: A setpoint action bounded by the published safe band changes decay and energy cost, and an unsafe setpoint is refused.
- Negative: The default setpoint reproduces today's decay exactly.

## FC2-COST-ALWAYS - Operating cost posts for a failed or empty cooler

**Severity:** Low  
**Status:** Open

**Claim.** The daily cooler cost posts even when the cooler is failed or holds nothing, so the agent pays for cooling it does not receive.

**Evidence.** Prompt note records FC-L1; `src/farmbench/engine/flower-enterprise.ts#postFlowerCoolerOperatingCost` is the posting authority.

**Fix.** `src/farmbench/engine/flower-enterprise.ts#postFlowerCoolerOperatingCost`

**Regression scenarios.**

- Positive: An empty cooler posts only standby cost and a failed one posts none until repaired.
- Negative: A loaded, working cooler posts the same cost as before.

Back to the [pack index](README.md).
