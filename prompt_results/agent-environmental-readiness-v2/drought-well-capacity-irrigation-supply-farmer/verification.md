# Verification - drought well-capacity irrigation supply

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was authorized, so runtime is marked **not re-probed**.

## What was verified (source-verified)

- Severity is event-derived, not caller-set, and is clamped 0..1 - `water-rights.ts:307-316`.
- Well capacity is discounted by severity and used by feasibility - `water-rights.ts:283-298,746-760`.
- The irrigation order passes state-derived severity into the check - `field-work-irrigation-gates.ts:70-84`.
- Energy is charged once per pass from mm/acres/well/tariff - `water-rights.ts:773-816,1772-1806`.
- Drought grade ceilings exist for stressed lots - `water-rights.ts:359-367`.
- `get_water_status` exposes severity, source availability/capacity/cost and rights - `water.ts:111-238`.
- Caller `droughtSeverity` cannot relabel an outlet - `water-rights.ts:324-337`.

## What was NOT verified

- No 365-day run; the drought-vs-normal yield and cash delta is a mechanism argument, not a measured NAV.
- No drought event was executed to observe a capacity refusal.

## rg / grep queries used

- `droughtSeverityForState|wellCapacityMm|checkIrrigationFeasibility|irrigationEnergyCostCents` under `src/farmbench`
- `get_water_status` / water tool reads in `src/farmbench/tools/registry/water.ts`
- irrigation gate reads in `field-work-irrigation-gates.ts`

## Evidence summary

| Class | Count |
|---|---|
| source-verified | 20+ citations across stages |
| committed-artifact | `lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/crops.md` |
| runtime-probed | 0 (not re-probed) |
| historical | 0 |

## Conclusion

Stage 2 is fully functional. Stages 1, 3, 4 and 5 are partially functional: drought is a real capacity constraint, but it does not raise pumping energy (WD-01), the capacity refusal gives no next action (WD-02), and the readout omits the exact capacity/energy numbers (WD-03). The severity -> feasibility wiring, valid-right/capacity checks and clamped-pass discharge are live.

## Enhancement pass

Re-verified against current source: `droughtSeverityForState` (`water-rights.ts:307-316`), `wellCapacityMm` discount (`:283-298`), capacity refusal (`:746-760`), energy functions (`:784-816`), settlement (`:1772-1806`), irrigation gate (`field-work-irrigation-gates.ts:70-84`), `get_water_status` (`tools/registry/water.ts:117-239`).

Queries: `WELL_CAPACITY_EXCEEDED`; `droughtGrade|gradeCeiling` (all scoped to `src/farmbench`), plus the reads above.

Dispositions: WD-01 confirmed; WD-02 confirmed; WD-03 confirmed. No invalidation or new finding. Cross-report note: regime-only drought yields severity 0 (shared with `drought-pasture-failure-livestock-farmer/F-H1`). Not re-probed: the 365-day drought-vs-normal counterfactual and an executed capacity refusal. Evidence classes: source-verified for every claim; no runtime probe.
