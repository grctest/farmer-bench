# Baler + hay equipment (`baler_hay_equipment`) — FarmBench individual-entity audit

Audit of the `baler_hay_equipment` machine ("Baler + hay equipment"), re-derived from current source on 2026-12-29 for `prompts/plan-prompt/equipment-20-baler-hay-equipment.md`.

## Verdict

**Fully functional (technical) after implementation; economic viability remains unproven** — source verification plus targeted regression tests. Every stage-1..11 finding in [findings-and-fixes.md](findings-and-fixes.md) is now implemented and verified by a test or probe; no finding remains "partially implemented" or left as future work. The used-baler NAV cliff, the contractor-baling dead path, the dead Night baler-calibration branch, the refused-bale wear leak, the missing bale-size/density seam, the day-1 baler calibration asymmetry, and the underpowered-tractor data gap are all fixed and covered by `tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts`. A fixed-seed 365-day end-to-end run was still not executed, so no entity profitability claim is made.

The original audit pass below was source-only; its evidence is preserved for traceability and the post-implementation status is recorded in the "Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md) and in [verification.md](verification.md).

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

Post-implementation status after the fixes recorded in [findings-and-fixes.md](findings-and-fixes.md); the parenthesised notes preserve the original audit observation.

| Stage | Technical | Notes |
|---|---|---|
| 1 Identity, catalog, acquisition | Fully functional | Used purchase now carries 1,378,125¢ NAV (list price less the 25% used-sale haircut) instead of 761,250¢ (F-BAL-02 fixed) |
| 2 Work enabled, compatibility | Fully functional | 75 hp floor, 1.5 m width, 0.5 h switch, one entry per op; underpowered refusal now carries `requiredPowerHp`/`offeredPowerHp` (F-BAL-10 fixed) |
| 3 Field conditions | Fully functional | Trafficability, weather wear multipliers (mud 2.5 / frozen 1.6 / forced 1.5) |
| 4 Settings and calibration | Fully functional | Moisture gate live; bale size/density setting persists on machine and lot (F-BAL-05 fixed); one bale-quality authority (F-BAL-04 fixed); new baler arrives calibrated (F-BAL-06 fixed) |
| 5 Operation, capacity, refuel | Fully functional | 1.5 m width → acres/h; tractor diesel via 120¢/L + 15¢, reserve 5 L; delivered fuel uses the quoted price with no 120¢ floor (F-BAL-08 verified) |
| 6 Wear, service, breakdown | Fully functional | 100 h / 500 km service, 0.25/0.6 hazard, 0.8–1.0 work-rate band; blocked-bale requeue now clears progress stamps so no wear/fuel is charged (F-BAL-03 fixed) |
| 7 Repair and parts | Fully functional | Downtime/express/yard/parts live; yard skill gate documented; repair net NAV matches the quote (F-BAL-08 verified) |
| 8 Winter lay-up, cold start | Fully functional | 8,500¢ lay-up, 0.25 cold-start risk, 8% / 6-night cold-soak cap; `lay_up_machine` schema advertises only honoured args (F-BAL-09 verified) |
| 9 Interaction with forage enterprise | Fully functional | Bale→feed/combustion live; custom-hire baling now mints a real bale lot and hay inventory row for the locked rate, refuses a field with no live windrow (F-BAL-01 fixed) |
| 10 Resale, auction, NAV | Fully functional | Fees/noise/relist live; legacy 4%/yr constants gone, live hammer uses the shared 5%/yr appraisal (F-BAL-07 verified) |
| 11 Failure modes and recovery | Fully functional | Specific codes; refused-bale reversal is ledger plus no-stamp (F-BAL-03 fixed) |
| 12 Profit, invariants, repeatability | Technical verified; economics unproven | Source settles NAV/invariants and targeted tests pass; no fixed-seed 365-day probe executed |

## Method

Source-first. Read `lat.md/`, `README.md` and `CHANGELOG.md`, then traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/scoring → invariants. No `bun test`, full check chain, model provider or dispatcher probe was run. `src/`, tests, catalogs, config and `lat.md/` were not modified.
