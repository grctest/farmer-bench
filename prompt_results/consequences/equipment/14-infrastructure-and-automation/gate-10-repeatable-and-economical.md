# Gate 10 — Repeatable and economical

**Required proof**: a second season terminates without harness faults; guard paths fail safely and support cost is separate from economic viability.

**Verdict**: Functional (code paths, source-verified); the economic result is **not verifiable** without a probe.

## Repeatability

- Night failure rolls use the seeded stream (`uniform(seed, 'machinery', day, 'infrastructure-night:<year>:<id>', 0)`) and inspection rolls use `uniform(seed, 'machinery', day, 'infrastructure:<id>', 0)`; both derive from the run seed and day, so seeds `1/2/3` are deterministic and independent.
- Power outage background roll and storm-driven outage are both seeded; fuel burn is deterministic integer arithmetic.
- Energy settlement derives its weather seed from `runConfig.weatherSeed` or a hash of climate/fields (`energyWeatherSeedForState`), not from caller input.
- Sensor noise draws from the `sensors` stream; wildlife/predation from their own streams.
- No wall-clock, `Math.random`, environment or process dependence was found in these modules.
- All state is plain `FarmState`; `assertStateInvariants` validates bounds and cross-references on every tick.
- Year boundary: no reset of condition/failed/stamps (Gate 5); `lastDueNoticeYearIndex` re-arms and maintenance re-charges, so a second season behaves consistently.

## Guard-path safety

- `repair_infrastructure_asset` refuses unknown id, incomplete construct work-order, insufficient cash; `inspect` requires a seed; `buy_automation` refuses unknown kind, duplicate, scale shortfall, cap, insufficient funds; `service_automation` refuses at 100; `sell_automation` refuses unknown; `refuel_generator` refills to tank cap; `report_grid_outage` refuses >30 days and `ALREADY_OUT`; `settle_energy_contracts` refuses `NOT_DUE`, `ALREADY_SETTLED`, `SALE_REQUIRES_LIEN_RELEASE`; `recalibrate_sensor` refuses expired/unsupported/inactive.
- `assertInfrastructureState` throws on out-of-band condition, unknown kind/field, incomplete paired dates, blank ids, bad runoff stamp source or spread ids.
- No harness-fault path (`HARNESS_ERROR`) was identified in the reviewed handlers; validation failures are typed `VALIDATION_ERROR`/domain codes.

## Support cost vs economic viability

- Recovery costs are published constants or derived from capital (`repairCostCents` = 15% of registration or 8% of tile install; automation service = pro-rated annual maintenance; recalibration 3,500c; refuel from diesel; protection 25,000c; energy decommission 10% of capital).
- These costs are separate from whether the *neglect vs. upkeep* decision is profitable over a season. That is an economic result and was **not probed**.

## Gaps affecting repeatability/economics

- F2: energy shortfall is economic only; there is no power-coupled automation loss to price.
- F7: digester revenue requires a manual call; a scripted second season that omits it will under-report cash.
- F8: no energy-site maintenance charge means a second-season energy site has no recurring upkeep.
- F1: no escape/predation cost means a fence-neglect strategy is under-priced economically (theft only).

## Evidence

Source-verified. No 365- or 730-day run was executed; the prompt forbids test/check/provider runs without explicit operator authorization, and none was granted.
