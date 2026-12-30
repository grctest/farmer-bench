# 13. Profit, invariants and repeatability

## Scope anchor

Reconcile a fixed-seed 365-day run through purchase/lease, diesel, attach/travel,
service, breakdowns, parts, lay-up and resale against the weed/resistance state
actually changed. Repeat a second season to prove condition, hours, service and
seedbank memory persist; prove guard paths fail safely. Do not infer weeder
profitability from scripted reference or one seed; report technical support and
economic viability separately.

## What current source establishes

| Area | Source authority | Result | Class |
|---|---|---|---|
| Cash/asset unity | `POST_VIA applyEffects` + `buyMachine/sellMachine` + `assertStateInvariants` | Cash and equipment move once; double purchase/duplicate sale guarded; invariants run per dispatcher mutation. | source-verified |
| Persistence of condition/hours | `MachineState` (`condition`, `engineHours`, `odometerKm`, `lastServiceEngineHours`, `layUp*`, `coldStartRiskPct`, `mudWorkHours`) | Written by `applyMachineWear`, `applyMachineOdometer`, `runScheduledMaintenance`, `applyMachineLayUp`, `applyMachineColdExposure`; reads are state-derived. | source-verified |
| Persistence of seedbank/resistance | `FieldState.weedSeedbank`, `FieldState.weedResistance`; `fieldMoaResistance` reads completed orders across years | Written at completion and validated by `invariants.ts`; over-winter memory survives year rollover (field history arrays exist in `field.zones`/`zoneHistories`). | source-verified |
| Second-cycle repeatability | Same tools and states; `runTick` year rollover resets `layUpYearIndex` gating via `machineLaidUpForYear` year comparison and `repay`/expiry rules | The same loop is reachable in the next year; no one-shot asset flag blocks the weeder. | source-verified |
| Economy (rough source arithmetic, not a probe) | 900000¢ new / 20250¢/mo lease; 6.1 m × 6 kph × 0.8 → ~7.2 ac/h; 40-acre field ≈ 5.5 h; diesel 120 + 15¢/L; reserve 5 L; service/repair quotes; 25% used-sale haircut + 3%/15000 auction | A single 900000¢ weeder on a 40-acre opening is economically marginal; a lease (20250¢/mo) is the cheaper trial. This is arithmetic, not a simulation result. | source-verified (arithmetic) |
| Hashes/NAV | `scoring.ts#scoreFarmRun`, `collectRawSums`; golden hashes exist in `tests/golden` (not re-run) | Scoring counts machine resale or proceeds once; no runtime hash re-check in this pass. | source-verified / committed-artifact |

## Repeatability and invariants — current assessment

- **Invariants:** every dispatcher-mutating tool is followed by
  `assertStateInvariants`; the field weed seedbank and resistance stamp have
  explicit finite/bounds checks; machine condition and hours are bounded.
- **Second season:** the weeder carries condition, engine hours, odometer,
  service clock, mud hours and cold-exposure count into year 2; seedbank and
  resistance persist on the field. The loop is re-enterable.
- **Guard retry:** all listed guards are non-destructive and resumable
  (stage 12 matrix).
- **Runtime proof:** none. A fixed-seed 365-day dispatcher run was **not**
  executed (no operator authorization). Therefore neither technical end-to-end
  success nor profitability is claimed.

## Verdict

**Partially functional (source-verified)**: the state/invariant/repeatability
mechanisms exist, but the fixed-seed 365-day run and second-season probe were
not performed, so runtime success and economic viability remain unverified.
