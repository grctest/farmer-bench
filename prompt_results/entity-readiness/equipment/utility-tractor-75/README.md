# Utility tractor (75 hp) — FarmBench individual-entity audit

Audit of the `utility_tractor_75` machine ("Utility tractor (75 hp)"), re-derived from current source on 2026-12-29 for `prompts/plan-prompt/equipment-01-utility-tractor-75.md`.

## Verdict

**Partially functional** — source-only verification. The tractor's catalog, acquisition, capability gating, wear/fuel/service/breakdown, calibration, lay-up/cold-start, repair, auction and NAV paths all exist and are wired into live handlers and the Night pass; the audit found several materially wrong or misleading economics/behaviour points and several low-severity policy/documentation drift points. No dispatcher probe was executed, so no runtime success is claimed.

- **Technical support:** substantially present from source (every prompt anchor resolved; every stage has a live handler → mutation → observation → ledger chain); defects are recorded in [findings-and-fixes.md](findings-and-fixes.md).
- **Economic result:** not verifiable from source alone. No fixed-seed 365-day run was executed; no entity profitability claim is made.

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
| 1 Identity, catalog, acquisition | Partially functional | Used-purchase NAV basis far below its 1,470,000¢ price (F-UT75-01) |
| 2 Work enabled, compatibility | Partially functional | Power/capability gates live; 30 kph catalog speed reaches switch travel only (F-UT75-02) |
| 3 Field conditions | Fully functional (source) | Wear, multipliers, grounding and 7 L/h burn wired |
| 4 Settings and calibration | Fully functional (source) | Calibration stamp resets 365-day clock; overdue planter penalty persists |
| 5 Operation, capacity, buffers, refuelling | Partially functional | 70 L tank, 5 L reserve, 2,000 L yard, bulk tiers live; delivery quote floors at 120¢ (F-UT75-05) |
| 6 Wear, service, breakdown | Fully functional (source) | 100 h / 500 km service, maintenance quote, 0.25/0.6 hazard, outage recovery |
| 7 Repair and parts | Partially functional | Downtime/express/yard/parts live; yard owner skill gap and netNav report (F-UT75-06) |
| 8 Winter lay-up and cold start | Fully functional (source) | 8,500¢ lay-up at Night, 0.25 cold-start risk, 6-night annual exposure cap |
| 9 Enterprise interaction | Fully functional (source) | Tractor counted as real machine capacity; grounded/laid-up fail safe; contractor fallback |
| 10 Resale, auction, NAV | Partially functional | Commission/transport/noise/lien/relist live; legacy 4%/yr constants stale (F-UT75-04) |
| 11 Failure modes and recovery | Fully functional (source) | Specific codes, enabling tools, non-destructive rejections |
| 12 Profit, invariants, repeatability | Not verifiable | Source settles NAV/invariants; no 365-day probe executed |

## Method

Source-first. Read `lat.md/`, `README.md` and `CHANGELOG.md`, then traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/scoring → invariants. No `bun test`, full check chain, or provider was run. `src/`, tests, catalogs, config and `lat.md/` were not modified.
