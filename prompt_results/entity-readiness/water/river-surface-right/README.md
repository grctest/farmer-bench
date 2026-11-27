# River surface right (`river_surface_right`) — entity audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — catalog identity, WR-right and acreage gate, surface drought cutoff, deterministic source selection, tariff carry-through, feasibility codes, frost/winterisation/burst/setback/drainage mechanics and once-only settlement are wired. Gaps: setback distance inputs have no producer, the NAV residual ignores purchase price, and the status cost readout shows energy only. |
| Economic viability | **Not verifiable** — no authorized fixed-seed 365-day dispatcher probe; source-derived arithmetic only. |

## Frame / evidence labels

- Seed **7**, ruleset `standard`, opening scenario: default farm with an irrigated field and no water right, horizon 365 days / 1460 ticks. **No dispatcher probe, `bun test`, full check chain or live provider was run.**
- **source-verified** current `src/farmbench`; **committed-artifact** design docs; **runtime-probed** none; **historical** prior audits not used for status.

## Verified core loop (source-verified)

- Catalog: `catalog/data/water/water.json:16–25` — 420 LPM, 80 ML/yr, 75% reliability, 0.9 kWh/ML, 11¢/kWh. `parseWaterCatalog` duplicate-id guard (`catalog/water.ts:17–33`); reliable flow `0.75 × 420 = 315 LPM`.
- Surface drought cutoff: `0.35 + (1 − reliability)·0.5 = 0.475`; availability `1 − severity/0.475` until severity ≥ 0.475 → 0 (`catalog/water.ts:76–78`). `buy_water_right` rejects an unavailable source with `VALIDATION_ERROR` + `SOURCE_UNAVAILABLE_DROUGHT` (`tools/registry/water.ts:276–305`); `selectWaterSource` excludes it (`catalog/water.ts:136–151`).
- `acquireWaterRight` (`water-rights.ts:209–261`) mints `WR-<fieldId>` with `expiresYearIndex = year + max(1, years)`; `buy_water_right` checks acreage ≤ field acres, caps years, derives price from catalog (`annual_limit×2,500×years + max_flow×100×years + acres×1,000`), and writes `energyCostCentsPerKwh = 11` onto the right (`water.ts:251–255, 334–343`).
- Feasibility: all seven codes in `checkIrrigationFeasibility` (`water-rights.ts:336–489`), live via `assertIrrigationOrderGates` (`field-work-irrigation-gates.ts:32–108`).
- Selection: surface energy cost `0.9 × 11 = 9.9¢/ML` vs well `1.8 × 12 = 21.6¢/ML`; with 315 LPM deliverable the surface wins on cost at zero drought, while at severity ≥0.475 it is filtered out and the well wins — deterministic and visible via `get_water_status` (`water.ts:103–203`).
- Settlement: `applyIrrigateCompletion` carries the right's catalog tariff into `irrigationEnergyCostCents` (`water-rights.ts:1230–1242`), applies stage weight, pivot uniformity, setback efficacy and VRI zones, and posts energy once.
- Hazards/drainage: day-280 winterisation, 65,000¢ burst repair with once-only posting (`tools/registry/infrastructure.ts:542–625`), frost gates, `tileDrainageForSoilWater` live in `agronomy-field-weather.ts:260`, `drainedWaterloggingFactor` live in `agronomy.ts:1250`, `setDrainageOutlet` via `manage_water_ops` (`water-operations.ts:152`).
- `fieldWaterBudgetView` has a live caller (`observability.ts:560`); `yield.ts#waterStressFactor` is advisory only. Both prompt notes are stale for the former, correct for the latter.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| RW-01 | Medium | Setback efficacy gate is consumed but its distance inputs have no producer |
| RW-02 | Medium | Right NAV residual (1,000¢/acre) ignores the surface right's much larger purchase price |
| RW-03 | Low | `get_water_status.costCentsPerMl` shows energy only, not right purchase amortisation |
| RW-04 | Low | Prompt's `fieldWaterBudgetView` "no caller" note is stale |

## Stage documents

The 12 existing stage files (`stage-01-identity-catalog.md` … `stage-12-profit-invariants-repeatability.md`) contain per-stage evidence matrices and complete traces. **Current-source corrections in `findings-and-fixes.md` override stale claims in those stage documents.** Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).
