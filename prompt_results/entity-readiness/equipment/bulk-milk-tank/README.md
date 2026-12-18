# The bulk milk tank (`bulk_tank`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | The tank is source-wired end to end: catalog identity/prices/14-day lead; one cash-accurate buy and one lease activation; a live 2,000 L collect gate; a persisted 3 °C / 4 °C / 9 °C cooling model driven by real tick and weather, a live `cooler_failure` event, `tankDumpNotice`, graded dump share, a real sale refusal and a posted dumped-milk loss; wear, service, breakdown, repair-as-time, lay-up, cold exposure, cold start, thermostat calibration, auction/relist and NAV. Two material gaps remain (below). |
| Economic viability | **Not established.** No fixed-seed 365-day run was executed (runtime probe forbidden), and a used unit is minted at roughly 52% of its 1,100,000¢ purchase price. Neither one seed nor a generic dairy margin is claimed to prove entity profitability. |

One machine entity only: `bulk_tank`, display name "Bulk milk tank (2000 L)", specialist T1, `construct`, 2,000 L, 14-day lead. Milk, cooling and pickup are audited only where the tank participates; the dairy enterprise, parlor as a separate asset, feed formulation and milk marketing are out of scope.

## Audit persona, seed and horizon (recorded per prompt §2)

| Field | Value |
|---|---|
| Persona | An agent shipping saleable milk profitably with one 2,000 L bulk tank over a full season, verifying every cooling tick and failure changes real milk, quality and cash state. |
| Fixed seed | `audit-bulk-tank-2026` (chosen for this audit; deterministic, **not executed**). |
| Ruleset | `realism_v1`, the single fixed mode in current source/docs (`lat.md/livestock.md`; `resolveRunConfig`). |
| Opening scenario | `standard` (canonical opening, `CANONICAL_OPENING_ID`). |
| Horizon | Day 1–365 inclusive, four phases/day (1,460 ticks). |
| Runtime probe | **Skipped** by operator instruction. No dispatcher path was re-probed; all dynamic findings are source-verified static evidence only. |

## Findings summary

| ID | Severity | Status | Title |
|---|---|---|---|
| BT-HEADROOM-OBS | Medium | Open | Tank fill/headroom absent from the primary observation and `get_dairy_status` |
| BT-REPAIR-ACCEPTS-MILK | Medium | Open | Collect selects an out-of-service/grounded tank and can still accept milk |
| BT-USED-NAV | Medium | Open (recomputed) | Used purchase is minted at ~52% of its price (deliberate anti-flip haircut) |

Counts by severity: **Critical 0 · High 0 · Medium 3 · Low 0**.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Fully functional |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings, temperature targets and calibration](04-settings-calibration.md) | Fully functional |
| 5 | [Operation, capacity, buffers and energy](05-operation-capacity-refuel.md) | Fully functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Partially functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Fully functional |
| 9 | [Interaction with the dairy enterprise it serves](09-enterprise-interaction.md) | Fully functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Fully functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, and "Resolved since prior audit".
- [verification.md](verification.md) — evidence classes, sources inspected, probes (none), limits, and resolved-since-prior-audit ledger.

Back to top.
