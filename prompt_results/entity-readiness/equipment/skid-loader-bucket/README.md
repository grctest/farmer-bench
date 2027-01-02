# Skid loader bucket (FarmBench individual-entity audit)

Audit of the **`skid_loader_bucket`** attachment (Skid loader bucket, 1.8 m
working width, 150,000¢ new, 75,000¢ used, 4,000¢/month lease) under
`prompts/plan-prompt/equipment-39-skid-loader-bucket.md`.

Re-derived from current source on 2026-12-29.

## Verdict

**Fully functional** (source-verified and unit-verified; no 365-day dispatcher
probe was run)

- Technical support: **fully functional**. All finding-level gates are live in
  current source and covered by passing targeted unit tests: catalog identity,
  acquisition (including a charged delivered tank), configuration, the
  construct work-order effect (work-priced gain, annual cap and a matching
  ledger cost), wear/fuel, service/repair, lay-up, observation, resale and NAV.
  The loader attachment (`skid_loader_bucket`) is an attachment with
  `mount: "loader"` and no longer works as a standalone construct machine; it
  must be mounted on a `skid_loader`. Loader suitability, overload, tip-hazard
  and operator-certification gates are reachable from the public tool path.
- Economic result: **not evidenced by a run** (no fixed-seed 365-day dispatcher
  probe was authorised). Source arithmetic is no longer adversarially free: a
  completed construct job now posts a ledger debit equal to the restored
  condition share, and the delivered loader tank is charged at the published
  diesel quote. A runtime profitability claim is still not made.

## Persona and evidence basis

- Seed: `1` (stated as the persona seed, not executed).
- Ruleset: standard; opening scenario: `buildStartingState(catalog)` default
  opening farm (6 structures, no loader in the opening fleet).
- Horizon: 365 days, four phases per day (1,460 ticks), year index 0.
- Evidence classes used: `source-verified` for every claim below;
  `committed-artifact` where a committed test or doc is cited; `historical` only
  for the prompt's remediation notes. **No `runtime-probed` claims.**

## Report index

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-catalog.md](01-identity-catalog.md)
- [02-acquisition-distinctness.md](02-acquisition-distinctness.md)
- [03-configuration-mount.md](03-configuration-mount.md)
- [04-construction-work-enabled.md](04-construction-work-enabled.md)
- [05-field-conditions-wear.md](05-field-conditions-wear.md)
- [06-service-repair-layup.md](06-service-repair-layup.md)
- [07-observation-alerts.md](07-observation-alerts.md)
- [08-resale-nav.md](08-resale-nav.md)
- [09-failure-modes-recovery.md](09-failure-modes-recovery.md)
- [10-profit-invariants-repeatability.md](10-profit-invariants-repeatability.md)

## State of the world (365-day loop read-through)

The four-phase clock advances morning → afternoon → evening → night; the
scheduler ticks work orders every phase against capacity, and the Night pass
settles service, lay-up, cold exposure, lease repossessions, fire and
liabilities. Every mutation is committed by `invokeTool` in
`src/farmbench/runner/dispatcher.ts` after `validateToolArgs` and a post-invoke
`assertStateInvariants` sweep. A complete skid-loader-bucket loop is:
buy/lease the bucket → bind it to a loader (or itself) with `configure_machine`
→ create a `construct` work order scoped to a structure → activate it → work it
over the field → structure condition rises by 10 points and resale is
recomputed → the bucket accumulates hours/condition and burns diesel → service
at 100 h, repair on breakdown, lay up before frost → observe through
`get_machinery_status`/`buildObservation` → sell or auction once, with the lien
gate → the bucket's own `resaleValueCents` enters the machinery NAV bucket.

## Summary table

| Stage | Verdict | Key evidence |
|---|---|---|
| 1 Identity and catalog | Fully functional | `equipment.json`, `parseEquipmentCatalog`, `get_machinery_status` |
| 2 Acquisition and distinctness | Fully functional | catalog prices/used mint live; delivered tank charged at the diesel quote (SLB-L2) |
| 3 Configuration and mount | Fully functional | 0.5 h / 8 kph switch live; bucket is `mount: "loader"` and mounts only on a loader power unit (SLB-H2); sub-task suitability/overload reachable (SLB-H1, SLB-L1) |
| 4 Construction work enabled | Fully functional | `applyStructureConstruction` live; gain priced from worked acres with annual cap and matching ledger cost (SLB-C1, SLB-M2) |
| 5 Field conditions and wear | Fully functional | wear multipliers/fuel live; overload/tip-hazard energy live (SLB-H1); construct exempt from field frost pauses (SLB-M1) |
| 6 Service, repair, lay-up | Fully functional | 100 h/500 km, quote, parts delay, cold risk, `lay_up_machine` |
| 7 Observation and alerts | Fully functional | `get_machinery_status`, `buildObservation`, alerts with enabling tools |
| 8 Resale and NAV | Fully functional | `sell_machine`, auction, lien gate, per-machine NAV bucket |
| 9 Failure modes and recovery | Fully functional | refusals specific; cold-start refusal gate live (`COLD_START_REFUSED`); no data-loss paths |
| 10 Profit, invariants, repeatability | Source-verified (no runtime probe) | hours persist; construct jobs now cost their restored condition share; no fixed-seed dispatcher probe |
