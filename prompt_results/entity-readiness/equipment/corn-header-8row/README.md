# Corn header (8-row) — individual-entity readiness audit

Entity: `corn_header_8row` — a combine-mounted 6.1 m header scoped to corn, corn_early, sorghum and sunflower; catalog condition 60 / 700000¢ resale (`catalog/data/equipment.json:802-827,1025-1028`).

## Verdicts

- **Overall: Partially functional.** the header loop is live end to end; published constants and anchors are not all persisted truth.

- **Technical support: Partial — acquisition, scope, combine-only mount, priced settings/mismatch loss, wear, repair, storm/cold/flood, sale and invariants are live; constant windows, weather-derived lodging and doc/anchor drift remain.**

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
| Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Distinct entry and lead queue; cash-resale basis differs from anchor. |
| Capability and compatibility | `stage-2-capability-compatibility.md` | Scope live; speed rating inferred from a constant. |
| Best and worst conditions | `stage-3-best-worst-conditions.md` | Loss responds to weather-derived lodging, not persisted stand state. |
| Settings and calibration | `stage-4-settings-calibration.md` | Priced once; window is a constant, gate looser. |
| Operation and capacity | `stage-5-operation-capacity.md` | Orders bind/queue; capacity speed from a constant; test weight persisted. |
| Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Wear, hazard, grounding and deadlines live. |
| Repair and parts | `stage-7-repair-parts.md` | Cited structure slice is documentation-only. |
| Winter, cold, storm | `stage-8-winter-storm.md` | Storm, cold and flood damage and protection live. |
| Crops, livestock, storage | `stage-9-crops-storage.md` | Mismatch is a real priced loss; lots gated by bin/moisture. |
| Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Source-truth sale; published anchor overstates cash. |
| Failure modes and recovery | `stage-11-failure-recovery.md` | Specific codes live; setting window gate looser. |
| Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Persistence holds; economics not verifiable from source-only. |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
- `verification.md` — what was checked, evidence classes and explicit non-probes.


## Scope guardrails observed
No source, test, catalog, config or `lat.md/` file was modified. Sibling entity folders were not touched. No `bun test`, full check chain, live provider or dispatcher probe was run. Prior audits were consulted only after source findings were formed, and only for ID/probe context.
