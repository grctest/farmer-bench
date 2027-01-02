# Utility tractor (75 hp) — FarmBench individual-entity audit

Audit of the `utility_tractor_75` machine ("Utility tractor (75 hp)"), re-derived from current source on 2026-12-29 for `prompts/plan-prompt/equipment-01-utility-tractor-75.md`.

## Verdict

**Functional — findings fixed and verified by targeted tests.** All seven findings in [findings-and-fixes.md](findings-and-fixes.md) are closed; the tree already carried the fixes for F-UT75-01/03/04/05 and F-UT75-02/F-UT75-06/F-UT75-07 were implemented in `src/`. Targeted `bun test` runs pass (35/35 for the tractor suite, 30/30 for the shared road-haul/repair guard). No fixed-seed 365-day dispatcher run was executed, so entity profitability is still not claimed.

- **Technical support:** present and regression-covered (see the Implementation status table in [findings-and-fixes.md](findings-and-fixes.md)).
- **Economic result:** not claimed here — no fixed-seed 365-day run was executed.

## Probe parameters (recorded, not executed)

| Parameter | Value |
|---|---|
| Seed | `ut75-audit-2026` |
| Ruleset | `standard` |
| Opening scenario | `standard` |
| Horizon | 365 days / 1,460 ticks (year index 0) |
| Runtime probe | **not performed** (no explicit operator authorization) |

## Evidence classes

- `source-verified` — read directly from the current `src/` tree.
- `source-derived arithmetic` — value computed from published constants/helper formulas; proves an impossibility or an arithmetic mismatch, not runtime success.
- `committed-artifact` — checked-in tests/prior reports (used only as pointers, not for current status).
- `runtime-probed` — none in this pass.

## Report contents

- [verification.md](verification.md) — anchor resolution, symbol census, lat.md references, method.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and positive/negative regression scenarios.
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
| 1 Identity, catalog, acquisition | Functional | Used purchase mints at the engine basis (F-UT75-01 fixed, tested) |
| 2 Work enabled, compatibility | Functional | Power/capability gates live; 30 kph travel rating drives switch travel and road fuel burn (F-UT75-02 fixed) |
| 3 Field conditions | Fully functional (source) | Wear, multipliers, grounding and 7 L/h burn wired |
| 4 Settings and calibration | Fully functional (source) | Calibration stamp resets 365-day clock; overdue planter penalty persists |
| 5 Operation, capacity, buffers, refuelling | Functional | 70 L tank, 5 L reserve, 2,000 L yard, bulk tiers live; delivery uses the quoted price (F-UT75-05 fixed) |
| 6 Wear, service, breakdown | Fully functional (source) | 100 h / 500 km service, maintenance quote, 0.25/0.6 hazard, outage recovery |
| 7 Repair and parts | Functional | Downtime/express/yard/parts live; owner exemption documented and totals reconcile (F-UT75-06/07 fixed) |
| 8 Winter lay-up and cold start | Fully functional (source) | 8,500¢ lay-up at Night, 0.25 cold-start risk, 6-night annual exposure cap |
| 9 Enterprise interaction | Fully functional (source) | Tractor counted as real machine capacity; grounded/laid-up fail safe; contractor fallback |
| 10 Resale, auction, NAV | Functional | Commission/transport/noise/lien/relist live; live 5%/yr appraisal curve only (F-UT75-04 fixed) |
| 11 Failure modes and recovery | Fully functional (source) | Specific codes, enabling tools, non-destructive rejections |
| 12 Profit, invariants, repeatability | Not verifiable | Source settles NAV/invariants; no 365-day probe executed |

## Method

Source-first. Read `lat.md/`, `README.md` and `CHANGELOG.md`, then traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/scoring → invariants. The implementation pass then applied the fixes recorded in [findings-and-fixes.md](findings-and-fixes.md) and verified them with the targeted `bun test` runs listed there (no full check chain or provider was run).
