# The irrigation pivot (`irrigation_pivot`) — entity readiness audit

**Overall verdict: Partially functional**

This is a **source-only audit of the current codebase**. No `bun test`, no fixed-seed dispatcher probe, and no live model provider were used. Runtime behavior was **not re-probed**; every material claim is labelled **source-verified**, **committed-artifact** or **historical**, and no claim of runtime success is made.

| Result | Summary |
|---|---|
| Technical support | **Partially functional.** The catalog identity, T2/12,000,000¢/28-day acquisition, `USED_UNAVAILABLE`/`LEASE_UNAVAILABLE` refusals, field binding, irrigation water-balance settlement, water-stress yield channel, wear/service/breakdown, repair/parts, auction/resale/NAV, winter burst-pipe state and once-only ledger settlement are source-wired. Two High gaps remain: the configured application rate is never consumed by irrigation settlement, and `hire_contractor` offers no irrigation service as a fallback when the pivot is out of service. |
| Economic viability | **Not verifiable.** A 12,000,000¢ capital outlay with no used and no lease path, a 28-day lead, financing/qualification prerequisites, and no executed fixed-seed irrigation season mean neither entity profitability nor a 365-day terminal state is established by static evidence. |

## Persona and evidence scope (recorded, not probed)

- **Seed:** `1` (recorded persona seed only; not executed in this audit).
- **Ruleset / config:** `standard`, default observability, no opt-in live-hazard or settlement flags.
- **Opening scenario:** `src/farmbench/engine/scenario.ts#buildStartingState` — the single 40-acre starting lease on parcel `home_place_40` (features `home_yard`, `shed`, `hopper`); opening cash 10,000,000¢; no opening worker; no pivot in the opening fleet.
- **Horizon:** 365 crop-year days / 1,460 ticks.
- **Runtime:** no dispatcher probe; no test command; no live model call. Findings are derived from current source and docs.

Everything about the one `irrigation_pivot` asset is in scope; fields, soils, weather, crops and contractors are examined only where a pivot action depends on them. The absence of used/lease paths is verified as a deliberate constraint, not treated as a gap.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Partially functional |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Partially functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings and calibration](04-settings-calibration.md) | Partially functional |
| 5 | [Operation, capacity, buffers and refuelling](05-operation-capacity-refuel.md) | Fully functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Partially functional |
| 9 | [Interaction with the enterprise it serves](09-enterprise-interaction.md) | Partially functional |
| 10 | [Resale, auction and NAV value](10-resale-auction-nav.md) | Fully functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, and items resolved since the prior audit.
- [verification.md](verification.md) — evidence classes, inspected sources, probe limits and scope guardrails.

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 3 |
| Low | 2 |

Top findings: **PV-01** (configured irrigation application rate is a dead setting), **PV-02** (no irrigation contractor fallback), **PV-03** (winter lay-up fee/cold exposure not gated on delivery and lay-up does not stand down burst).

Back to the [pack index](../../README.md).
