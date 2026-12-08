# Verification - 55 biogas-revenue farmer

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current**
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime behaviour: **not re-probed**.

## What was verified (source-verified)

- Digester build, herd/power gates, capital and liability postings: `src/farmbench/engine/diversified-enterprises.ts:969-1091`.
- Biogas settlement postings and digestate lot creation: `src/farmbench/engine/diversified-enterprises.ts:1094-1216`.
- Digestate application and soil effect: `src/farmbench/engine/diversified-enterprises.ts:1219-1328`.
- Constants and flat-revenue declaration: `src/farmbench/engine/diversified-enterprises.ts:262-301`.
- Tool entries and reported fields: `src/farmbench/tools/registry/diversification.ts:323-421`.
- Disposal proceeds and decommission cash: `src/farmbench/tools/registry/diversification.ts:773-865`.
- Power gate: `src/farmbench/engine/power-system.ts:215-224`.
- Design intent: `lat.md/enterprise-economics.md:59-71`.

## What could not be verified

- Actual cash trajectory and soil-nitrogen change over a season (no harness run).
- Whether the 55 benchmark lens (mapped to verification traceability in `runner/lifecycle-drivers-environmental.ts:1479-1486`) reflects biogas revenue at all; this is noted as an observation, not asserted as a defect.

## Queries used

- `rg "settleBiogasRevenue|applyDigestate|buildDigester|DIVERSIFIED_RESALE_SHARE" src/farmbench`
- `rg "decommission" src/farmbench`

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | all findings and stage claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Enhancement pass

Re-derived from current source; runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days would be the fixed setup if a probe were authorized).

What was re-verified:

- Digester build gates, capital and decommission postings, structure resale: `src/farmbench/engine/diversified-enterprises.ts:969-1091`.
- Biogas settlement cash/cost postings and digestate lot: `src/farmbench/engine/diversified-enterprises.ts:1094-1216`.
- Digestate application guards and soil effect: `src/farmbench/engine/diversified-enterprises.ts:1219-1328`.
- Tool entries and reported fields: `src/farmbench/tools/registry/diversification.ts:323-421, 506-544`.
- Disposal proceeds and decommission cash: `src/farmbench/tools/registry/diversification.ts:773-865`.
- Structure-sale occupancy gate (new finding): `src/farmbench/tools/registry/structures.ts:51-260`.
- Power gate: `src/farmbench/engine/power-system.ts:215-224`.
- Profit-opportunity coverage for biogas: `src/farmbench/engine/profit-opportunities.ts` (no `settle_biogas_revenue` entry).

What could not be verified:

- Actual cash trajectory and soil-nitrogen change over a season (no harness run).
- Whether the 55 benchmark lens (mapped to verification traceability at `runner/lifecycle-drivers-environmental.ts:1479-1486`) reflects biogas revenue at all; this remains an observation, not an asserted defect.
- Whether `sell_structure` on a digester structure is reachable in a live session (no dispatcher probe); the source has no digester occupancy check.

Queries used (tool-level grep, not `rg` shell commands): `DIGESTER_MIN_HEAD|DIGESTER_ANNUAL_REVENUE|DIGESTATE_VALUE_CENTS_PER_KG|DIGESTATE_HANDLING_COST_CENTS_PER_KG|BIOGAS_REVENUE_IS_FLAT`; `settleEnergyContracts|settleBiogasRevenue|creditPowerExportMeter|creditStandalonePowerSurplus|settlePowerExport|powerExportQuoteCents`; `settle_energy_contracts|settle_biogas_revenue`; `decommission`; `'fertilizer'`; `sell_structure`; `resaleValueCents`; `function structureInUse`.

Evidence-class summary for this pass:

| Class | Count |
| --- | --- |
| source-verified | all re-checked findings and the new finding |
| committed-artifact | 0 |
| runtime-probed | 0 (not authorized) |
| historical | 0 |
