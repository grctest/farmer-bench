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
