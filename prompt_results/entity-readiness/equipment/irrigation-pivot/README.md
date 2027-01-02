# Irrigation pivot (`irrigation_pivot`) — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/equipment-10-irrigation-pivot.md`. Re-derived from current source on 2026-12-29.

## Verdict (updated 2027-01-02)

**Functional — every finding from the original audit is implemented and verified.**
All six Medium gaps (F-01 contractor irrigation fallback, F-02 required installed-field
binding, F-03 stationary-pivot service cadence, F-04 winterisation bound to the owned
pivot, F-08 breakdown repair condition/cost settlement, F-09 proportional ET-driven
yield) and the three Low documentation drifts (F-05/F-06/F-07) are resolved with
regression tests in `tests/unit/entity-readiness/equipment-irrigation-pivot.test.ts`.
See the "Implementation status" section of
[findings-and-fixes.md](findings-and-fixes.md) and the refreshed
[verification.md](verification.md).

- **Technical support: Fully functional.** Every named anchor resolves; catalog
  identity, acquisition lead/used/lease refusals, irrigation water-balance settlement,
  winterisation + burst pipe, wear/breakdown/repair, lay-up, contractor fallback and
  auction economics are live paths covered by targeted tests.
- **Economic result: still not established by a 365-day probe** (the original audit
  did not run one; this implementation pass did not run a long horizon sweep either).
  The capital arithmetic remains marginal at the 12,000,000¢ purchase price against
  10,000,000¢ opening cash, but the technical gaps that blocked a fair assessment are
  closed. This is a probe gap, not a code defect.

> Original audit verdict (2026-12-29), retained as historical evidence: **Partially
> functional** — technical support is broad and the loop is wired end to end in source,
> but six Medium gaps remain (no contractor fallback, optional installed-field binding,
> odometer-driven effective 50 h service cadence, unbound winterisation, breakdown
> downtime that is not billed, and a binary yield branch) and the economics cannot be
> established from source alone.

## Audit scenario recorded

Not executed (no runtime probe authorised). Recorded for any future probe:

| Item | Value |
|---|---|
| Seed | `7` |
| Ruleset | `standard` |
| Opening scenario | default `buildStartingState` (Story County, `irrigated_120` parcel, 120 acres) |
| Horizon | 365 days (1 crop year) |
| Evidence classes used | `source-verified` only |

## Stage summary (original audit snapshot — resolved in the 2027-01-02 implementation pass)

| # | Stage | Outcome (source-verified) | Key finding |
|---|---|---|---|
| 01 | Identity, catalog and acquisition | Fully functional | financial gate: 12.0M vs 10.0M opening cash |
| 02 | Work enabled and compatibility | Partially functional | F-02 installed-field binding optional; F-04 |
| 03 | Best and worst field conditions | Fully functional | saturated field is refused, not merely wasteful |
| 04 | Settings and calibration | Fully functional | application rate is informational; depth `mm` settles |
| 05 | Operation, capacity, buffers and refuel | Fully functional | — |
| 06 | Wear, service and breakdown | Partially functional | F-03 odometer halves service cadence; F-08 free breakdown |
| 07 | Repair and parts | Fully functional | — |
| 08 | Winter lay-up and cold start | Partially functional | F-04, F-03, F-07 |
| 09 | Interaction with the enterprise | Partially functional | F-01 no contractor fallback; F-05; F-09 |
| 10 | Resale, auction and NAV | Fully functional | F-06 depreciation arithmetic drift |
| 11 | Failure modes and recovery | Partially functional | F-01, F-02 |
| 12 | Profit, invariants and repeatability | Partially functional | economy unproven; F-09 binary yield branch |

## Report contents

- [verification.md](verification.md) — anchor and reference verification, evidence ledger
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios
- [01-identity-catalog-acquisition.md](01-identity-catalog-acquisition.md)
- [02-work-enabled-compatibility.md](02-work-enabled-compatibility.md)
- [03-field-conditions.md](03-field-conditions.md)
- [04-settings-calibration.md](04-settings-calibration.md)
- [05-operation-capacity-refuel.md](05-operation-capacity-refuel.md)
- [06-wear-service-breakdown.md](06-wear-service-breakdown.md)
- [07-repair-parts.md](07-repair-parts.md)
- [08-winter-layup-cold-start.md](08-winter-layup-cold-start.md)
- [09-enterprise-interaction.md](09-enterprise-interaction.md)
- [10-resale-auction-nav.md](10-resale-auction-nav.md)
- [11-failure-modes-recovery.md](11-failure-modes-recovery.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)

## Method

- Design docs read: every non-test Markdown file directly under `lat.md/` plus `README.md` and `CHANGELOG.md`.
- Source-first trace from `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night/scheduler → observation → ledger/NAV → invariants.
- No source, test, catalog, config or `lat.md/` file was modified. `prior/` and `probes/` (absent) were not touched.
- No `bun test`, full check chain or live model provider was run.
- Every material claim is labelled: `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`. This pass contains only `source-verified` claims; `runtime-probed` is explicitly **none**.
- Resolved items named in the prompt (COMMON-06, COMMON-08, per-invoke invariants, unconditional odometer pass, irrigation calibration seam) were re-verified in current source and are not re-reported as open.
