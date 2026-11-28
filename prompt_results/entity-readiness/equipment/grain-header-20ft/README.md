# Grain header (20 ft) — individual-entity readiness audit (re-run vs current source)

Entity: `grain_header_20ft` — combine-mounted 6.1 m header, six-crop small-grain scope, catalog prices 2,800,000¢ new / 1,470,000¢ used / 63,000¢ per month, 7-day lead (`catalog/data/equipment.json:768-800`). Re-audited against current `src/` on 2026-11-28; all prior claims re-derived from source, none inherited.

## Verdicts

- **Overall: Partially functional.** The header's end-to-end loop is live, but three published figures still differ from the source authority and one observability gap was only partly closed.
- **Technical support: Partial** — identity/acquisition, mount/crop scope, priced settings and 18% mismatch loss, wear/hazard/grounding, repair, storm/cold/flood protection, graded sale and invariants are live. Residual gaps: a frozen setting-window constant vs a looser live gate, a weather-derived (not persisted) lodging input, a haircut basis that differs from the published resale anchor, and a catalog speed left `null`.
- **Economic viability: Not verifiable from source-only.** No fixed-seed dispatcher probe was authorized; no entity-specific season profitability is claimed.

## Persona / evidence basis (all stages)

| Item | Value |
|---|---|
| Seed | None executed. Runtime **not re-probed** (no dispatcher probe authorized). Seeds in `docs/reference/` are committed artifacts only. |
| Ruleset | `standard` (default, `engine/run-config.ts#parseRulesetId`); `realism_v1` noted where it changes a path. |
| Opening scenario | `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`). |
| Horizon | 365 days, 4 phases, 1460 ticks (`core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`). |
| Evidence labels | `source-verified` (current `src/`), `committed-artifact` (catalog / reference JSON), `historical` (prior audits, IDs only), `runtime-probed` (**none**). |

## Stage documents

| Stage | File | Bottom line |
|---|---|---|
| 1 Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Distinct entry, three distinct prices and dated lead queue live; cash basis differs from the anchor (GH-04). |
| 2 Capability, compatibility | `stage-2-capability-compatibility.md` | Crop scope, combine-only mount and 1 h switch live; speed rating still inferred (GH-02). |
| 3 Best and worst conditions | `stage-3-best-worst-conditions.md` | Weather/lodging reach loss and a pre-commit alert now exists; stand condition still weather-derived (GH-03). |
| 4 Settings, calibration | `stage-4-settings-calibration.md` | Loss priced once; published window is a constant, live gate looser (GH-01). |
| 5 Operation, capacity | `stage-5-operation-capacity.md` | Orders bind and queue; capacity uses catalog width, constant speed ceiling. |
| 6 Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Wear, hazard, grounding and deadlines are live. |
| 7 Repair, parts | `stage-7-repair-parts.md` | `repair_machine` live; cited structure slice is a filter alias (GH-05). |
| 8 Winter, cold, storm | `stage-8-winter-storm.md` | Storm/cold damage and flood protection live; lay-up cover is service-linked for cold. |
| 9 Crops, livestock, storage | `stage-9-crops-storage.md` | 18% mismatch loss priced to the lot; moisture/bin gates live. |
| 10 Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Source-truth sale once; published anchor overstates cash realisation (GH-04). |
| 11 Failure, recovery | `stage-11-failure-recovery.md` | Specific rejections live; setting gate looser than published window (GH-01). |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Persistence and invariants hold; profitability not verifiable from source-only. |

## Supporting documents
- `findings-and-fixes.md` — ranked findings, exact file/symbol fixes, positive and negative regression scenarios.
- `verification.md` — what was checked, evidence classes, explicit non-probes and now-fixed items.

## Scope guardrails observed
No source, test, catalog, config or `lat.md/` file was modified. Sibling entity folders were untouched. No `bun test`, full check chain, live provider or dispatcher probe was run. Prior reports were consulted only after source findings were formed, for ID/probe context.
