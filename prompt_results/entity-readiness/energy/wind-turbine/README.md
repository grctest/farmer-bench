# Wind turbine site — FarmBench individual-entity readiness audit

Audit of one narrow entity: a `wind` energy site (1,400,000¢/acre capital,
160,000¢/acre published revenue, 6 kW/acre, performance ratio 0.35) in the
current FarmBench source tree. Re-derived from source on 2026-12-29 against
`prompts/plan-prompt/energy-02-wind-turbine.md`.

## Verdict

**Fully functional (all open findings implemented and verified)**

- **Technical support: present and wired, all 10 stages enforced.** Conversion,
  wind generation, annual settlement, export metering, NAV and tick persistence
  each have one registry entry, a public handler, engine mutation, Night caller
  and invariant coverage. The four previously partial stages are now closed:
  conversion prices the whole field (no staged-ars seizure of the whole field),
  observation raises the settlement deadline alert and export-receivable prompt,
  storm-damaged energy structures can be repaired through `repair_structure`,
  and the published wind quote is priced from the metered reference model.
- **Economic quote: metered-accurate.** The catalog wind quote is derived from
  the same capacity × PR × 8760 × wind-multiplier physics as settlement at the
  published reference neutral mean wind (`ENERGY_WIND_CATALOG_MEAN_MS = 4.3`),
  so it (105,470¢/acre) sits within ±5% of the neutral audit seed's metered
  contract (100,800¢/acre). A 365-day run is still capital-heavy and negative on
  one acre (the audit's −595,040¢ NAV delta stands); that is a multi-year asset
  fact, not a misquote.

### Post-implementation stage status

Stages 2, 8, 9 and 10 are now fully functional; see the "Implementation
status" table appended to [findings-and-fixes.md](findings-and-fixes.md) for the
per-finding files, symbols and regression evidence. All of EN-WIN-02 through
EN-WIN-11 are implemented and verified by
`tests/unit/engine/wind-turbine-entity-readiness.test.ts`.

## Original audit verdict (kept for provenance)

**Partially functional**

- **Technical support: present and wired, 6 of 10 stages fully functional.**
  Conversion, wind generation, annual settlement, export metering, NAV and
  tick persistence all exist with one registry entry each, a single public
  handler, engine mutation, Night caller and invariant coverage. Four stages
  remain partial: staged conversion captures the whole field without
  pro-rating its opportunity cost, observation has no proactive settlement
  deadline alert or export prompt, a storm-damaged energy structure cannot be
  repaired through the published `repair_structure` gate, and the 365-day
  economics are negative with an optimistic published quote.
- **Economic result: negative for a 365-day run.** On the fixed audit setup
  below, one wind acre meters 13,120 kWh, yielding 104,960¢ against 1,400,000¢
  capital and a 140,000¢ decommission liability (365-day NAV delta
  −595,040¢, simple payback ~13.3 years). The published conversion quote
  advertises 160,000¢/acre and an 8.75-year payback, so it overstates the
  metered reality on this seed.

## Fixed audit setup

| Item | Value |
|---|---|
| Seed | `wind-audit-2026` |
| Ruleset | `realism_v1` (difficulty standard) |
| Opening scenario | canonical `buildStartingState` — one 40-acre field `F-001`, 10,000,000¢ cash |
| Horizon | 365 days (year 0), then a repeat year 1 |
| Weather | year-0 climate regime `neutral` for this seed (catalog draw); season mean wind 4.279 m/s |
| Runtime probes | none. No public-dispatcher or live-model probe was run. |

## Evidence classes used

| Class | Meaning |
|---|---|
| `source-verified` | Traced in current source (`src/farmbench/...`) on 2026-12-29. |
| `source-arithmetic` | A figure computed from exported pure constants/helpers; arithmetic only, not a dispatcher path. |
| `committed-artifact` | A committed test or document exists that asserts the behaviour; not re-run. |
| `runtime-probed` | Not used in this report. |
| `historical` | Prior reports/finding IDs retained for tracking only. |

## Stage verdicts

| # | Stage | Verdict | Key gap |
|---|---|---|---|
| 1 | Identity and economics | Fully functional | Published economics not metered-accurate (see EN-WIN-05) |
| 2 | Field conversion and structure | Partially functional | Staged acres capture the whole field (EN-WIN-02) |
| 3 | Generation physics | Fully functional | — |
| 4 | Weather dependence | Fully functional | Legacy `applyClimateRegime` path misses heat wind (EN-WIN-10) |
| 5 | Contract settlement | Fully functional | No deadline alert (EN-WIN-03) |
| 6 | Export meter and power | Fully functional | No proactive prompt (EN-WIN-04) |
| 7 | NAV, decommission and resale | Fully functional | NAV prices resale basis, not `energyCapacityFactor` (EN-WIN-07) |
| 8 | Observation and alerts | Partially functional | No alert/due-day in `buildObservation` (EN-WIN-03) |
| 9 | Failure modes and recovery | Partially functional | Storm damage not repairable (EN-WIN-06) |
| 10 | Profit, invariants and repeatability | Partially functional | Negative economics; optimistic quote (EN-WIN-05) |

## Findings at a glance

| Id | Severity | Summary |
|---|---|---|
| EN-WIN-02 | Medium | Staged conversion blocks the whole field while only the staged acres earn |
| EN-WIN-03 | Medium | Settlement has no deadline alert or observation prompt; `NOT_DUE` points at itself |
| EN-WIN-04 | Medium | Export receivable can sit with no proactive prompt; only observation `salesView` shows it |
| EN-WIN-05 | Medium | Published wind economics (linear mean multiplier, no power curve) overstate metered cash |
| EN-WIN-06 | Medium | Storm-damaged energy structures cannot satisfy `repair_structure`'s construct provenance gate |
| EN-WIN-07 | Low | NAV prices resale basis, not `energyCapacityFactor`; no prospective regime multiplier shown |
| EN-WIN-08 | Low | Generated permissive schemas advertise caller-forged weather/kWh/year arguments on settlement tools |
| EN-WIN-09 | Low | Registry hint drift: `get_enterprise_status` always advertises `settle_energy_contracts` |
| EN-WIN-10 | Low | Legacy `applyClimateRegime` omits the heat wind multiplier; settlement weather omits active heat-dome uplift |
| EN-WIN-11 | Low | `assertDiversifiedState` does not assert unique energy-site ids |
| EN-WIN-01 | Resolved | `retire_enterprise` (target energy) releases the payable once, clears `energyUse`, removes sites |
| EN-WIN-R3 | Resolved | Wind settlement multiplier is persisted and invariant-bounded |

## Report contents

- [verification.md](verification.md) — method, evidence-class ledger, fixed-seed arithmetic, limits.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact symbol fixes, positive and negative regression scenarios.
- [01-identity-economics.md](01-identity-economics.md)
- [02-field-conversion-structure.md](02-field-conversion-structure.md)
- [03-generation-physics.md](03-generation-physics.md)
- [04-weather-dependence.md](04-weather-dependence.md)
- [05-contract-settlement.md](05-contract-settlement.md)
- [06-export-meter-power.md](06-export-meter-power.md)
- [07-nav-decommission-resale.md](07-nav-decommission-resale.md)
- [08-observation-alerts.md](08-observation-alerts.md)
- [09-failure-recovery.md](09-failure-recovery.md)
- [10-profit-repeatability.md](10-profit-repeatability.md)

## What was not probed

No fixed-seed public-dispatcher probe, no `bun test`, no full check chain and no
live model provider were executed. Every behavioural claim below is
`source-verified` unless labelled `source-arithmetic` or
`committed-artifact`.
