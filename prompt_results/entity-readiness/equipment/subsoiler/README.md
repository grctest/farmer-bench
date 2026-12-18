# The subsoiler (`subsoiler`) — individual-entity readiness audit

**Overall verdict: Partially functional.** The deep-till life cycle is present in current source — catalog identity, 7-day lead, 150 hp power gate, 3 m width, validated depth/spacing, draft fuel uplift, wear, service, breakdown, repair, lay-up, cold soak, subsoil-to-field settlement, auction and recovery all have live callers — but two mechanics are incomplete and one economic signal is materially misleading.

| Result | Assessment |
|---|---|
| Technical support | **Partially functional.** Core loop is source-wired end to end; deep-compaction relief ignores implement condition and deep-rip depth/spacing does not slow the work order. All previously reported wiring gaps are resolved in current source. |
| Economic viability | **Not established / not verifiable.** No runtime probe was performed. Source arithmetic shows a used purchase mints resale NAV far below the price paid and that high-draft diesel is charged, but no fixed-seed season was run, so no profitability claim is made. |

## Audit decision record

| Item | Value |
|---|---|
| Entity | `subsoiler` ("Subsoiler"), T1 tractor-drawn tillage implement, `till`, 150 hp required, 3 m, 5 kph catalog working speed, 7-day new lead, absent from the opening fleet |
| Fixed seed (recorded, not executed) | `subsoiler-audit-2026` |
| Ruleset | `reference` (default); realism-only behaviour not assumed |
| Opening scenario | `baseline` opening fleet; the subsoiler must be acquired |
| Horizon | 365-day single year, four phases per day (morning / afternoon / evening / night) |
| Runtime probe | **Skipped per operator instruction.** No dispatcher path, test suite, model provider or live probe was run. All evidence is **source-verified** (or explicitly labelled historical / committed-artifact); no finding claims runtime success. |

Evidence classes used below: **source-verified** (derived from current source/docs in this session), **committed-artifact** (dated in-repo artifact, not re-probed), **historical** (prior report used only as a lead), **runtime-probed** (none in this audit).

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Partially functional |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings, depth and calibration](04-settings-calibration.md) | Fully functional |
| 5 | [Operation, capacity, buffers and refuel](05-operation-capacity-refuel.md) | Partially functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Fully functional |
| 9 | [Interaction with the crop enterprise](09-enterprise-interaction.md) | Partially functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | SUB-CONDITION-RELIEF |
| Medium | 2 | SUB-DRAFT-CAPACITY, SUB-USED-NAV |
| Low | 0 | — |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, and "Resolved since prior audit".
- [verification.md](verification.md) — evidence classes, inspected sources, probes and limits.
