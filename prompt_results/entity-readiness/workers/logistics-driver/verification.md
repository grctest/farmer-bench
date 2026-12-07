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
- Whether the 5 L reserve hard-refuses a haul (it is a reserve floor/alert in the code read).
- Generated fallback schema parity for logistics-domain tools (minified JSON table not
  inspectable without a shell) - unconfirmed, not found missing.
- CONTRACTOR hauling economics (out of scope and deliberately not merged).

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
