# Corn header (8-row) — individual-entity readiness audit (re-run vs current source)

Entity: `corn_header_8row` — combine-mounted 6.1 m header scoped to corn, corn_early, sorghum, sunflower; catalog prices 2,200,000¢ new / 1,155,000¢ used / 49,500¢ per month, 7-day lead (`catalog/data/equipment.json:802-827`). Re-audited against current `src/` on 2026-11-28; all claims re-derived from source.

## Verdicts
- **Overall: Partially functional.** The header loop is live, but published figures diverge from source authorities and the `corn_early` alias expectation is only satisfied by a priced mismatch, not alias expansion.
- **Technical support: Partial** — identity/acquisition, mount/crop scope, 1 h switch, priced settings and 18% soybean mismatch, wear/hazard/grounding, repair, storm/cold/flood, graded sale and invariants are live. Residual gaps: frozen window constant vs looser gate, weather-derived lodging input, haircut cash basis, `null` catalog speed, and alias documentation.
- **Economic viability: Not verifiable from source-only.** No fixed-seed dispatcher probe was authorized.

## Persona / evidence basis (all stages)
| Item | Value |
|---|---|
| Seed | None executed. Runtime **not re-probed** (no dispatcher probe authorized). Reference seeds are committed artifacts only. |
| Ruleset | `standard` (default); `realism_v1` noted where it changes a path. |
| Opening scenario | `standard`. |
| Horizon | 365 days, 4 phases, 1460 ticks. |
| Evidence labels | `source-verified`, `committed-artifact`, `historical`, `runtime-probed` (**none**). |

## Stage documents
| Stage | File | Bottom line |
|---|---|---|
| 1 Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Distinct entry, three prices, dated lead queue live; cash basis differs (CH-04). |
| 2 Capability, compatibility | `stage-2-capability-compatibility.md` | Four-crop scope, combine-only mount, 1 h switch live; speed inferred (CH-02); `corn_early` literal (CH-06). |
| 3 Best and worst conditions | `stage-3-best-worst-conditions.md` | Weather/lodging reach loss; pre-commit alert now present; stand condition weather-derived (CH-03). |
| 4 Settings, calibration | `stage-4-settings-calibration.md` | Loss priced once; constant window vs looser gate (CH-01). |
| 5 Operation, capacity | `stage-5-operation-capacity.md` | Orders bind/queue; integer bushels and 56 lb/bu test weight where required. |
| 6 Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Wear, hazard, grounding, deadlines live. |
| 7 Repair, parts | `stage-7-repair-parts.md` | `repair_machine` live; cited structure slice is an alias (CH-05). |
| 8 Winter, cold, storm | `stage-8-winter-storm.md` | Storm/cold damage and flood protection live; cold path checks shed condition. |
| 9 Crops, livestock, storage | `stage-9-crops-storage.md` | 18% soybean mismatch priced and stamped; moisture/bin gates live. |
| 10 Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Source-truth sale once; anchor overstates cash (CH-04). |
| 11 Failure, recovery | `stage-11-failure-recovery.md` | Specific rejections live; gate looser than published window (CH-01). |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Persistence holds; profitability not verifiable from source-only. |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with exact fixes and regression scenarios.
- `verification.md` — checks, evidence classes, non-probes and now-fixed items.

## Scope guardrails observed
No source, test, catalog, config or `lat.md/` file was modified. Sibling entity folders untouched. No `bun test`, check chain, live provider or dispatcher probe was run. Prior reports consulted only after source findings were formed.
