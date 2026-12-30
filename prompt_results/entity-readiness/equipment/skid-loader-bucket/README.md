# Skid loader bucket (FarmBench individual-entity audit)

Audit of the **`skid_loader_bucket`** attachment (Skid loader bucket, 1.8 m
working width, 150,000¢ new, 75,000¢ used, 4,000¢/month lease) under
`prompts/plan-prompt/equipment-39-skid-loader-bucket.md`.

Re-derived from current source on 2026-12-29.

## Verdict

**Partially functional**

- Technical support: **partially functional**. Catalog identity, acquisition,
  configuration, the construct work-order effect, wear/fuel, service/repair,
  lay-up, observation, resale and NAV are live in current source. Two advertised
  loader-specific gates are dead on the public path (attachment sub-task
  suitability, overload, tip hazard and loader operator certification), and the
  attachment can be used as a standalone construct machine with no base loader.
- Economic result: **not evidenced by a run, and adverse on source arithmetic**.
  The construct condition gain is a flat 10 points per completed order
  regardless of work performed, yielding roughly 0.93 M¢ of structure NAV for
  ~150 k¢ of bucket plus fuel (finding SLB-C1 / EQ-C1). No fixed-seed 365-day
  dispatcher probe was run (not authorised), so no runtime success is claimed.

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
| 2 Acquisition and distinctness | Partially functional | catalog prices/used mint live; attachment is independent of loader (SLB-H2) |
| 3 Configuration and mount | Partially functional | 0.5 h / 8 kph switch live; sub-task suitability unreachable (SLB-H1, SLB-M3, SLB-L1) |
| 4 Construction work enabled | Partially functional | `applyStructureConstruction` live; flat gain (SLB-C1), once-per-year gate (SLB-M2) |
| 5 Field conditions and wear | Fully functional (dead overload gate) | wear multipliers/fuel live; overload/tip energy dead (SLB-H1) |
| 6 Service, repair, lay-up | Fully functional | 100 h/500 km, quote, parts delay, cold risk, `lay_up_machine` |
| 7 Observation and alerts | Fully functional | `get_machinery_status`, `buildObservation`, alerts with enabling tools |
| 8 Resale and NAV | Fully functional | `sell_machine`, auction, lien gate, per-machine NAV bucket |
| 9 Failure modes and recovery | Partially functional | refusals specific; no cold-start refusal code; no data-loss paths |
| 10 Profit, invariants, repeatability | Not verifiable (source arithmetic adverse) | hours persist; EQ-C1 exploit; no runtime probe |
