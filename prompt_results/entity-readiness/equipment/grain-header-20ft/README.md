# Grain header (20 ft) — individual-entity readiness audit

Entity: `grain_header_20ft` — a combine-mounted 6.1 m header scoped to soybean, winter_wheat, oats, barley, canola and dry_bean; catalog condition 60 / 800000¢ resale (`catalog/data/equipment.json:768-800,1019-1023`).

## Verdicts

- **Overall: Partially functional.** the end-to-end header loop is live in current source, but several published figures are engine constants or book anchors rather than persisted truth.

- **Technical support: Partial — acquisition, crop scope, combine-only mount, priced settings/mismatch loss, wear/hazard/grounding, repair, storm/cold/flood damage, sale and invariants are live; remaining gaps are a constant setting window, weather-derived lodging and doc/anchor drift.**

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
| Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Distinct entry and lead queue live; cash-resale basis differs from the anchor. |
| Capability and compatibility | `stage-2-capability-compatibility.md` | Crop scope and combine-only mount live; speed rating inferred from a constant. |
| Best and worst conditions | `stage-3-best-worst-conditions.md` | Loss responds to weather-derived lodging; no persisted stand condition observable. |
| Settings and calibration | `stage-4-settings-calibration.md` | Loss priced once; published window is a constant and gate bounds differ. |
| Operation and capacity | `stage-5-operation-capacity.md` | Orders bind and queue; capacity uses header width but a constant speed ceiling. |
| Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Wear, hazard, grounding and service deadlines are live. |
| Repair and parts | `stage-7-repair-parts.md` | Repair live with repeat guard; cited structure symbol is a slice. |
| Winter, cold, storm | `stage-8-winter-storm.md` | Storm/cold/flood live; lay-up protection is stamp-based. |
| Crops, livestock, storage | `stage-9-crops-storage.md` | 18% mismatch loss is a live priced branch; lots gated by moisture/bin. |
| Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Source-truth sale once; published anchor overstates cash realisation. |
| Failure modes and recovery | `stage-11-failure-recovery.md` | Specific rejections live; setting gate looser than published window. |
| Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Persistence and invariants hold; profitability not verifiable from source-only. |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
- `verification.md` — what was checked, evidence classes and explicit non-probes.


## Scope guardrails observed
No source, test, catalog, config or `lat.md/` file was modified. Sibling entity folders were not touched. No `bun test`, full check chain, live provider or dispatcher probe was run. Prior audits were consulted only after source findings were formed, and only for ID/probe context.
