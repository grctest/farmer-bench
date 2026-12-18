# The barn-and-machine-shed manager (barn / machine_shed) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | The two structures resolve as distinct persisted assets with live catalog/build/sale/repair/lay-up tools; the 40% storm cap, 15% flood base exposure, 20-head failed-barn capacity gate, condition-driven resale and single-posting ledger paths are source-wired. Storm damage is over-broad (every triggered storm writes down every structure, with no structure-level dedup), failed-barn capacity is a move-time gate only, and shelter credit / flood-protection horizon are only partially rechecked. |
| Economic viability | Not established. No fixed-seed 365-day housing-and-lay-up run was executed (runtime not re-probed), and a source-verified opening-basis divergence exists between the opening structure resale basis and the published build basis. Neither generic reference profitability nor one seed is claimed as structure profitability. |

## Persona, seed, ruleset, opening scenario and horizon (recorded for all evidence here)

- **Fixed seed (nominal, recorded not executed):** `barn-shed-audit-2026`. No dispatcher path was run under it; it is recorded so any future runtime probe is reproducible.
- **Ruleset:** `realism_v1` (the single shipped ruleset per `lat.md/livestock.md` and `lat.md/README` split; `resolveRunConfig` fails closed on unknown labels).
- **Opening scenario:** one `barn` (2,000 sq_ft, condition 70, 2,500,000¢ resale) and one `machine_shed` (3,000 sq_ft, condition 70, 2,000,000¢ resale), opening fleet without a construct-capable machine; barn used for animal housing, shed for equipment lay-up.
- **Horizon:** 365 crop-year days / 1,460 ticks / four phases per day.
- **Evidence mode:** source-first. **Runtime was not re-probed** (no fixed-seed dispatcher probe was authorized or run). All claims are labelled **source-verified**, **committed-artifact**, or **historical**; none is **runtime-probed**.

Every stage document carries a claim → symbol → evidence-class matrix and the full trace (public tool/schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol).

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Fully functional |
| 2 | [Capability and compatibility](02-capability-compatibility.md) | Partially functional |
| 3 | [Best and worst conditions](03-best-and-worst-conditions.md) | Partially functional |
| 4 | [Settings and calibration](04-settings-calibration.md) | Partially functional |
| 5 | [Operation and capacity](05-operation-capacity.md) | Fully functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Partially functional |
| 8 | [Winter, cold and storm exposure](08-winter-cold-storm.md) | Partially functional |
| 9 | [Interaction with crops, livestock and storage](09-interaction.md) | Partially functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Partially functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings (High 1, Medium 5, Low 1, Critical 0), exact file/symbol fixes, paired positive/negative regression scenarios, and "Resolved since prior audit".
- [verification.md](verification.md) — evidence classes, inspected sources, probes and limits.

## Top findings

1. **BS-STRUCTURE-STORM-SCOPE (High)** — every triggered storm/hail/derecho/blizzard event writes down *all* structures, with no per-structure dedup.
2. **BS-SHELTER-CREDIT (Medium)** — a bare `laidUp` stamp with no shed id still earns cold/storm shelter (BS-01 remains open at source).
3. **BS-BARN-CAPACITY-MOVE-ONLY (Medium)** — the 20-head loss gates new moves but neither evicts housed head nor derates production, and no invariant rechecks it.
