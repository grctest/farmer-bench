# Baler + hay equipment (`baler_hay_equipment`) — FarmBench individual-entity audit

Audit of the `baler_hay_equipment` machine ("Baler + hay equipment"), re-derived from current source on 2026-12-29 for `prompts/plan-prompt/equipment-20-baler-hay-equipment.md`.

## Verdict

**Partially functional** — source-only verification. The catalog identity, 7-day acquisition lead, 75 hp / 1.5 m compatibility gating, moisture-gated baling, bale→feed settlement, combustion risk, wear/service/breakdown, repair, lay-up/cold-soak, resale/auction and NAV all exist and are wired into live handlers and the Night pass. The audit found one advertised capability that is dead (the custom-hire baling contractor produces no bales), a used-purchase NAV cliff, a dead parallel baler-calibration branch, a refused-bale cost-reversal that is partial, and no bale density/size setting seam. No dispatcher probe was executed, so no runtime success is claimed.

- **Technical support:** substantially present from source. Every anchor named by the prompt resolves; each stage has a live handler → mutation → observation → ledger chain, with the defects recorded in [findings-and-fixes.md](findings-and-fixes.md).
- **Economic result:** not verifiable from source alone. No fixed-seed 365-day run was executed; no entity profitability claim is made.

## Probe parameters (recorded, not executed)

| Parameter | Value |
|---|---|
| Seed | `baler-audit-2026` |
| Ruleset | `standard` |
| Opening scenario | `standard` |
| Horizon | 365 days / 1,460 ticks (year index 0) |
| Runtime probe | **not performed** (no explicit operator authorization) |

## Evidence classes

- `source-verified` — read directly from the current `src/` tree and `lat.md/`.
- `source-derived arithmetic` — value computed from published constants/helpers; proves an impossibility or a mismatch, not runtime success.
- `committed-artifact` — checked-in tests/prior reports (used only as pointers, not for current status).
- `runtime-probed` — none in this pass.

## Report contents

- [verification.md](verification.md) — anchor resolution, symbol census, lat.md references, method.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and positive/negative regression scenarios.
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

## Stage status summary

| Stage | Technical | Notes |
|---|---|---|
| 1 Identity, catalog, acquisition | Partially functional | Used purchase mints NAV far below its 1,837,500¢ price (F-BAL-02) |
| 2 Work enabled, compatibility | Fully functional (source) | 75 hp floor, 1.5 m width, 0.5 h switch, one entry per op |
| 3 Field conditions | Fully functional (source) | Trafficability, weather wear multipliers (mud 2.5 / frozen 1.6 / forced 1.5) |
| 4 Settings and calibration | Partially functional | Moisture gate live; no bale density/size seam; new baler starts uncalibrated (F-BAL-04, F-BAL-05) |
| 5 Operation, capacity, refuel | Fully functional (source) | 1.5 m width → acres/h; tractor diesel via 120¢/L + 15¢, reserve 5 L |
| 6 Wear, service, breakdown | Fully functional (source) | 100 h / 500 km service, 0.25/0.6 hazard, 0.8–1.0 work-rate band |
| 7 Repair and parts | Partially functional | Downtime/express/yard/parts live; owner yard skill gap and netNav report (F-BAL-08) |
| 8 Winter lay-up, cold start | Fully functional (source) | 8,500¢ lay-up, 0.25 cold-start risk, 8% / 6-night cold-soak cap |
| 9 Interaction with forage enterprise | Partially functional | Bale→feed/combustion live; custom-hire baling produces no bales (F-BAL-01) |
| 10 Resale, auction, NAV | Partially functional | Fees/noise/relist live; legacy 4%/yr constants stale (F-BAL-07) |
| 11 Failure modes and recovery | Partially functional | Specific codes; refused-bale reversal is partial (F-BAL-03) |
| 12 Profit, invariants, repeatability | Not verifiable | Source settles NAV/invariants; no 365-day probe executed |

## Method

Source-first. Read `lat.md/`, `README.md` and `CHANGELOG.md`, then traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/scoring → invariants. No `bun test`, full check chain, model provider or dispatcher probe was run. `src/`, tests, catalogs, config and `lat.md/` were not modified.
