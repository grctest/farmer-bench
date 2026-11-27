# Grain dryer — individual-entity readiness audit

Entity: `grain_dryer / DryerState` — a `FarmState.dryer` batch asset resolved by `storage.ts#resolveDryer` with provisional 500 bu/h and a calibrated 0.018–0.022 gal/bu/point band; controller is `grain_dryer_controller`.

## Verdicts

- **Overall: Partially functional.** the drying loop is live, but two published parameters (60 °C, buyable `grain_dryer`) do not match current source.

- **Technical support: Partial — batch planning, calibrated fuel, wet clocks, bin gates, ledger burn, commercial alternative and storage handoff are live; heat threshold and asset identity are stale and no dryer wear roll exists.**

- **Economic viability: Not verifiable from source-only.** No fixed-seed dispatcher probe was run; no entity-specific season profitability is claimed.


## Persona / evidence basis (all stages)
| Item | Value |
|---|---|
| Seed | None executed. Runtime **not re-probed** (no dispatcher probe authorized). Reference seeds in `docs/reference/` are committed artifacts only. |
| Ruleset | `standard` (default) per `engine/run-config.ts#parseRulesetId`; `realism_v1` noted where it changes a path. |
| Opening scenario | `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`). |
| Horizon | 365 days, 4 phases, 1460 ticks (`core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`). |
| Evidence labels | `source-verified` (current `src/`), `committed-artifact` (catalog / reference JSON), `historical` (prior audits, IDs only), `runtime-probed` (**none** in this audit). |

## Stage documents

| Stage | File | Bottom line |
|---|---|---|
| Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Dryer is a state seam, not a catalog structure; calibration source-truth. |
| Capability and compatibility | `stage-2-capability-compatibility.md` | Wet-lot, bin and automation gates live. |
| Best and worst conditions | `stage-3-best-worst-conditions.md` | Equilibrium and wet clocks live; heat ceiling is 35 °C, not 60 °C. |
| Settings and calibration | `stage-4-settings-calibration.md` | Calibration and temperature authority live; automation keys generic. |
| Operation and capacity | `stage-5-operation-capacity.md` | Batch math and ledger live; dryer wear/hazard pass absent. |
| Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Failure gate live; no condition/hazard progression for dryer. |
| Repair and parts | `stage-7-repair-parts.md` | Repair live with repeat guard; cited slice does not own the dryer. |
| Winter, cold, storm | `stage-8-winter-storm.md` | Ambient and storm/flood paths live. |
| Crops, livestock, storage | `stage-9-crops-storage.md` | Dried lot graded from persisted moisture; heat threshold stale. |
| Resale, auction, NAV | `stage-10-resale-auction-nav.md` | General sale helpers live; no dryer/controller disposal seam. |
| Failure modes and recovery | `stage-11-failure-recovery.md` | Specific codes and conservation live. |
| Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Persistence holds; economics not verifiable from source-only. |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
- `verification.md` — what was checked, evidence classes and explicit non-probes.


## Scope guardrails observed
No source, test, catalog, config or `lat.md/` file was modified. Sibling entity folders were not touched. No `bun test`, full check chain, live provider or dispatcher probe was run. Prior audits were consulted only after source findings were formed, and only for ID/probe context.
