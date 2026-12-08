# Verification - logistics driver

## Evidence setup

- Seed `42`, current ruleset, opening scenario `standard diversified farm`, horizon `365` days.
- Runtime **not re-probed** (no harness run authorized; `bun test`, check chain, provider and lat
  CLI forbidden by the audit brief).

## Verified from source

- `logistics` role and its distinct `1700-3000` c/hr band; out-of-band wage rejection.
- Skill floor (`HAUL_MIN_SKILL = 0.5`), `cdlGateForHaul`, and the 150-mile farm exemption.
- 25-short-ton payload, 80,000 lb GVW, Feb-Apr 15,000 lb axle limit, with specific codes.
- Elevator queue throughput/idle cost and its settlement posting; 5 L fuel reserve alert.
- Per-diem is absent from `src/` (not simulated, no hidden line).
- Payroll once, comp premium, injury/quit, haul review, observation of CDL/exemption/queued hauls.

## Not verified

- Any 365-day run, driver profitability, second-season persistence.
- CONTRACTOR hauling economics (out of scope and deliberately not merged).
- Generated fallback schema parity for logistics-domain tools (minified JSON table not
  inspectable without a shell) - unconfirmed, not found missing.

## Enhancement pass

Re-verified against current source (fixed setup unchanged: seed 42, current ruleset, "standard
diversified farm", 365 days; runtime not re-probed):

- LG-01: `SPECIALTY_FOR_OPERATION.haul/transport_machine = 'machine_operator'`
  (`scheduler/index.ts:249-250`) and the specialty refusal at `:344-358`. **Confirmed.**
- LG-02: `DEFAULT_BUSHEL_WEIGHT_LB = 56` is used at `scheduler/index.ts:452`, `crop-haul.ts:407,416`,
  `registry-work-order-activation.ts:590,594` and `observe-views.ts:3006`, while `elevator.ts:42`
  documents 60 lb/bu for soybeans. **Confirmed, scope corrected.**
- LG-03: `AXLE_FROST_LIMIT` (`scheduler/index.ts:471`) vs `SPRING_FROST_AXLE_LIMIT`
  (`crop-haul.ts:436`). **Confirmed.**
- LG-04: owner fallback at `logistics.ts:1144-1146`. **Confirmed.**
- The previously unverified 5 L reserve question is now settled from source:
  `scheduler/machine-capability.ts:285-300` returns `FUEL_EMPTY` at `tank <= FUEL_TANK_RESERVE_L`
  before binding. The stage-2 "floor/alert only" claim was corrected.

What could not be re-verified: runtime behaviour of any dispatch path, a 365-day economics run,
second-season persistence, and the generated fallback schemas (minified JSON not readable without a
shell). Queries used: `FUEL_TANK_RESERVE_L`, `DEFAULT_BUSHEL_WEIGHT_LB`, `haulComplianceVerdict`,
`haulLoadGate`, `machineCapabilityVerdict`, `SPECIALTY_FOR_OPERATION`, `cdlGateForHaul`,
`machineServiceOverdue`, plus direct reads of `scheduler/index.ts`, `scheduler/machine-capability.ts`,
`crop-haul.ts`, `elevator.ts`, `registry-work-order-activation.ts`, `tools/registry/logistics.ts`
and `observe-views.ts`.

Evidence-class summary for this pass: source-verified - 3 confirmed, 1 corrected, 0 invalidated,
0 new; no committed-artifact, runtime-probed or historical claims relied on.

## Queries used

- `grep`: `cdlGateForHaul|FARM_CDL_EXEMPT_MILES|HAUL_MIN_SKILL|payload_tons|grossVehicleWeightLb|axleLimitLb`,
  `queueIdleCostCents|elevatorQueueCost|FUEL_TANK_RESERVE_L|perDiem|per_diem|per-diem`,
  `haulComplianceVerdict|haulLoadGate`, `specialty|assignees|intervalDays`.
- `glob`: registry and engine TypeScript lists, labour catalogue JSON.
- `lat_search` returned no results, so docs were read directly (`lat.md/scheduler.md`,
  `lat.md/machinery-labor.md`, `lat.md/core-primitives.md`-adjacent source comments,
  `lat.md/spatial-realism.md` references) alongside source.

## Evidence-class summary

- source-verified: all matrix rows and all four findings.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.
