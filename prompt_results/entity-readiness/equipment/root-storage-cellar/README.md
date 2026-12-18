# The root-cellar manager (`ROOT-STORAGE-n` / `ROOT-STORE-n`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Verdict |
|---|---|
| Technical support | **Partially functional.** Build/acquisition, cwt/t/short-ton occupancy, capacity/overflow, Night storability-and-decay, grade-at-sale, frost, storm/flood, repair, resale and recovery are wired to live callers. Three material caveats remain: caller-reported cellar climate drives Night decay; the cure band and cure/hold timers are prose/lot-day arithmetic rather than persisted climate timers; and root-cellar repair carries an undisclosed construct-work-order prerequisite. |
| Economic viability | **Not established.** A source-only audit cannot prove a profitable fixed-seed 365-day root-storage year. Storability (0.45–0.95), 1–12 % loss per 30 days, clamp multipliers, grade haircuts and resale haircuts are source-verified arithmetic, but no dispatcher run was executed. |

## Persona / audit parameters (recorded, not executed)

- **Seed:** `rc-audit-2026` (declared audit seed; **no dispatcher probe was run**).
- **Ruleset:** `standard` (`src/farmbench/engine/run-config.ts#difficulty ?? 'standard'`); `realism_v1` noted as the alternate ruleset.
- **Opening scenario:** `standard` canonical opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`, `buildStartingState`).
- **Horizon:** 365 days, four-phase (morning / afternoon / evening / night) clock; second storage year is the repeatability check.
- **Runtime probe:** not re-probed (no operator authorization). All dynamic claims are **source-verified** static traces; nothing is labelled `runtime-probed`.

## Scope

One ventilated root store built by `build_root_storage` (operations domain) or auto-created by `store_root_crop` (storage domain). Potato cure → hold → sale and sugar-beet clamp → frost protection → sale are in scope only as the store mediates them. Grain bins, dairy, greenhouse and processing are out of scope except where they gate a root lot's grade, feed diversion or sale.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Fully functional |
| 2 | [Capability and compatibility](02-capability-compatibility.md) | Fully functional |
| 3 | [Best and worst conditions](03-best-worst-conditions.md) | Partially functional |
| 4 | [Settings and calibration](04-settings-calibration.md) | Partially functional |
| 5 | [Operation and capacity](05-operation-capacity.md) | Fully functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Partially functional |
| 7 | [Repair and parts](07-repair-parts.md) | Partially functional |
| 8 | [Winter, cold and storm exposure](08-winter-cold-storm-exposure.md) | Partially functional |
| 9 | [Interaction with crops, livestock and storage](09-interaction-crops-livestock-storage.md) | Fully functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, and *Resolved since prior audit*.
- [verification.md](verification.md) — evidence classes, sources inspected, probes and limits.

**Findings by severity:** High 1 · Medium 3 · Low 2.

Top findings: (1) `RC-CALLER-CLIMATE` — Night root decay uses caller-reported temperature/RH; (2) `RC-CURE-TIMERS` — cure/hold timing is lot-day arithmetic, cure band not persisted; (3) `RC-REPAIR-PREREQ` — a damaged root cellar cannot reach `repair_structure` without an undisclosed construct work order.
