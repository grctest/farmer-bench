# Row hoe (`row_hoe`) agentic-readiness audit

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — catalog identity, buy/lease, work-order binding, weed-seedbank reduction, wear/breakdown, repair, lay-up and sale/auction all have live handlers and Night callers, but the hoe-specific identity reaches settlement only through a caller-supplied string label, work capacity is caller-forged rather than catalog-derived, calibration can mint condition for free, and lay-up/cold-start consequences are not binding work gates. |
| Economic viability | **Not verifiable** — no fixed-seed public-dispatcher probe was authorized, and source-verified exploits (`RH-001`, `RH-003`) mean any observed margin would not prove an honest row-hoe return. |

Method: read-only, **source-first**. All non-test `lat.md/*.md` (excluding `tests/**` and `.cache/**`), root `README.md` and `CHANGELOG.md` were read for design intent only. Findings were then derived from current `src/` and `catalog/data/`; prior audit folders were consulted only afterwards for ID continuity. No `bun test`, no full check chain, no live provider, no dispatcher probe.

## Evidence labels

| Label | Meaning |
|---|---|
| `source-verified` | Derived by direct reading of current `src/` / catalog with exact symbols and file:line. |
| `committed-artifact` | Dated prose/JSON (`lat.md/`, `CHANGELOG.md`, `docs/reference/**`); dated evidence, not proof of today's runtime. |
| `runtime-probed` | A fixed-seed dispatcher run. **None in this audit** — no operator authorization. |
| `historical` | Prior audit claims; used only to preserve IDs or suggest probes, never to establish status. |

## Fixed persona (recorded, not executed)

- Machine: one `row_hoe` / "Row hoe", `weeder` T1, 75 hp tractor-mounted, 6.1 m, sole operation `weed` (`src/farmbench/catalog/data/equipment.json:599-624`).
- Seed: **3** (the published profitable reference seed, `README.md:3`); ruleset: `standard`; opening: canonical standard opening; horizon: 365 days / 4 phases / 1460 ticks.
- Scope: tractor, operator, fuel, row-crop field and buyer are considered only where inter-row hoeing depends on them. Mechanical weeder, sprayers, planters, livestock, bees, orchard, greenhouse and processing are out of scope.
- Seed 1 and generic reference profitability are not treated as proof of row-hoe profitability.

## Seven gates

Exposed · Reachable · Executed · Effective · Observable and recoverable · Settled and durable · Repeatable and economical. A helper, constant, state field or notice without a live caller is **not** an implemented loop.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 1 | 7 | 6 | 4 |

## Top findings

| ID | Sev | One-line finding |
|---|---|---|
| RH-001 | Critical | `calibrate_equipment` with no `kind` grants +1 condition for free on every new round, minting resale/NAV on a worn hoe with no cash. |
| RH-002 | High | Weed settlement reads `order.configuredAttachmentId` only, while activation reads `configuredAttachmentId ?? machine.equipmentId`; a row hoe bound as the power unit runs the *weeder* ladder (0.55 efficacy on medium weeds). |
| RH-003 | High | Work-order capacity is caller-supplied `implementWidthM`/`speedKmh` (defaults 6 m/6 kph); the catalog 6.1 m width is used only for transport width, never for area rate. |
| RH-004 | High | `runScheduledMaintenance` charges full-condition restoration parts (2% floor is only a minimum), not the advertised 2% of value + 12000¢. |
| RH-005 | High | `refuel` invents a 100 L tank and a 12 L/h burn on the hoe even though the catalog declares `fuel_capacity_l: null` / `fuel_l_per_hour: null`. |

## Stage documents

| Stage | Focus | Verdict |
|---|---|---|
| [stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md) | ID `row_hoe`, literals, unique loader, `weed` operation, provider visibility | Functional |
| [stage-2-acquisition-cash-lease-used.md](stage-2-acquisition-cash-lease-used.md) | 400000¢ buy, 9000¢/month lease, used 58/2000 h, ledger | Partially functional |
| [stage-3-work-enabled-compatibility.md](stage-3-work-enabled-compatibility.md) | `weed` work order, 75 hp tractor, 0.5 h attach/8 kph, operator | Partially functional |
| [stage-4-best-worst-field-conditions.md](stage-4-best-worst-field-conditions.md) | Mud/frozen/forced wear, grounding, trafficability, weed stage | Partially functional |
| [stage-5-settings-calibration.md](stage-5-settings-calibration.md) | No fake weeder interval; genuine calibration consequences | Not functional as advertised |
| [stage-6-operation-capacity-buffers-refuel.md](stage-6-operation-capacity-buffers-refuel.md) | Diesel tiers, 5 L reserve, capacity, partial field, dry tank | Partially functional |
| [stage-7-wear-service-breakdown.md](stage-7-wear-service-breakdown.md) | Wear formula, 100 h service, hazard, Night maintenance | Partially functional |
| [stage-8-repair-parts.md](stage-8-repair-parts.md) | Quote/downtime, express, yard skill gate, rejected quote | Partially functional |
| [stage-9-winter-layup-cold-start.md](stage-9-winter-layup-cold-start.md) | 8500¢ lay-up, 8%/6-night cap, cold start, reverse transition | Partially functional |
| [stage-10-crop-enterprise-interaction.md](stage-10-crop-enterprise-interaction.md) | Seedbank reduction, row-crop gate, canopy timing, skill injury | Partially functional |
| [stage-11-resale-auction-nav.md](stage-11-resale-auction-nav.md) | Resale, 3%+15000¢ auction, relist, NAV single-count | Partially functional |
| [stage-12-failure-modes-recovery.md](stage-12-failure-modes-recovery.md) | Guard rejections, non-destructive retries, invariant stability | Partially functional |
| [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) | 365-day reconciliation, second season, economic verdict | Not verifiable |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — all 18 ranked findings, exact fixes, positive and negative regressions.
- [verification.md](verification.md) — what was read, traced and explicitly not probed, with gate-by-gate summary.
