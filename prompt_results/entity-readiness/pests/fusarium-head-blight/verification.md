# Fusarium head blight (`fusarium_head_blight`) — verification

## Fixed evidence setup
- Seed: `42`; Ruleset: current; Opening scenario: "standard diversified farm"; Horizon: 365 days.
- **Runtime behaviour: not re-probed.** No `bun test`, full check chain, live provider, `lat` CLI, or dispatcher probe.

## What was verified (source-verified)
- `PEST_PROFILES.fusarium_head_blight` values, hosts and stage gate (`pests.ts:407-421`).
- Pressure math (`pests.ts:749-902`) and weather caller (`crop-zones.ts:1617-1658`).
- Advisory-vs-live classification of the five named helpers.
- Wheat/barley harvest branch, grade mapping, DON stamping (barley only), malting rejection (`crop-completion-harvest.ts:936-1078`, `:1170-1176`, `:1330`).
- `fusariumTimingAdjustment` hardcoded curve (`crop-quality.ts:1964-1989`).
- Mycotoxin consumers (`drying.ts:918-960`, `crop-quality.ts:2641-2662`).
- Resistance and beneficial/wildlife live paths (`application-constraints.ts:1794-1824`, `agronomy.ts:617-726`, `beneficials.ts:283-356`, `wildlife.ts:330`, `:506`).
- Spray gates and rejection codes.
- `CROP_SPRAY_WINDOWS` barley entry vs absent winter-wheat entry (`pests.ts:1250-1282`).

## What could not be verified
- 365-day economics (grade/DON saved vs 2,400¢/acre and resistance carryover) — needs a dispatcher run, not authorised.
- Second-season persistence end-to-end.
- Whether spray cash is posted at creation or execution (only beneficial/winterisation funds checks confirmed).
- Full downstream sale-outlet enforcement (lot truth confirmed; every buyer not traced).

## Queries / commands used
- `grep` across `src` for the named helpers, `diseaseSeverityYieldFactor|donRiskPct|mycotoxinRiskIndex|fusariumRejected|fusariumTimingAdjustment|potatoBlightTimingAdjustment|sclerotiniaTimingGrade`, `settledPestProfileId`, `blightPressure`, `diseaseGrade`.
- Direct `read` of the cited ranges.
- `rg` unavailable (`rg: command not found`); grep tool used instead.

## Evidence-class summary
- source-verified: all findings FB-1..FB-5.
- committed-artifact: `lat.md/precision-agronomy.md` intent statements.
- runtime-probed: none.
- historical: prior V-03/V-04/V-05 IDs; not relied on.

## Overall verdict
**Partially functional.** Technical support partial (barley strong, winter wheat incomplete); economic viability **not verifiable** from source.
