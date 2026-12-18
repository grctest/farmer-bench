# River surface right (`river_surface_right`) — individual-entity readiness audit

Prompt: `prompts/plan-prompt/water-02-river-surface-right.md`.
Re-derived from **current source** (not from the prior report; that report is a historical lead only).

## Persona record

| Field | Value |
|---|---|
| Seed | `7` (fixed, recorded; **not** executed) |
| Ruleset | `standard` |
| Opening scenario | base 40-acre farm with an `irrigation_pivot` parcel and a `home_yard` farmstead; the agent treats `river_surface_right` as its high-capacity, drought-sensitive supply |
| Horizon | 365 days / one crop year (with a second season used only for source-derived persistence reasoning) |
| Runtime probe | **Not re-probed** — no dispatcher probe was authorized; no `bun test`, check chain, or model provider was used |

Evidence classes: **source-verified** for every current claim; **historical** for the prior report and prompt notes (RS-01/RS-02/WF-02/RESOLVED-1/2/4); **committed-artifact** none; **runtime-probed** none.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — identity, purchase, all seven feasibility codes, surface drought cutoff at feasibility **and** settlement, 11¢/kWh tariff, frost/winterisation/burst, setbacks, drainage and settlement are live and source-verified. Two material gaps remain: a free implicit well right bypasses the purchased surface right, and the agent-facing capacity readouts apply the well drought curve instead of the surface cutoff. |
| Economic viability | **Not verifiable** (no authorized 365-day run). Source arithmetic shows the 1-year purchase (282,000¢ on 40 acres) greatly exceeds its 40,000¢ NAV residual and there is no resale path; profitability requires yield gains that no source authority quantifies. |

## Document index

- [stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md)
- [stage-2-right-acquisition-and-cost.md](stage-2-right-acquisition-and-cost.md)
- [stage-3-feasibility-gates.md](stage-3-feasibility-gates.md)
- [stage-4-source-selection-under-drought.md](stage-4-source-selection-under-drought.md)
- [stage-5-volume-energy-stage-weights.md](stage-5-volume-energy-stage-weights.md)
- [stage-6-yield-effect-and-uniformity.md](stage-6-yield-effect-and-uniformity.md)
- [stage-7-frost-winterisation-burst.md](stage-7-frost-winterisation-burst.md)
- [stage-8-setbacks-and-environment.md](stage-8-setbacks-and-environment.md)
- [stage-9-drainage-interaction.md](stage-9-drainage-interaction.md)
- [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md)
- [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Key source anchors

`src/farmbench/catalog/data/water/water.json` · `src/farmbench/catalog/water.ts#loadWaterCatalog/#parseWaterCatalog/#waterSourceById/#waterSourceReliableFlowLpm/#waterSourceDroughtAvailability/#waterSourceCostCents/#waterSourceDailyCapacityLpm/#selectWaterSource` · `src/farmbench/engine/water-rights.ts#ensureFieldWater/#acquireWaterRight/#wellCapacityMm/#checkIrrigationFeasibility/#irrigationEnergyCostCents/#applyIrrigateCompletion/#fieldWaterSetbackCheck/#fieldWaterBudgetView` · `src/farmbench/tools/registry/water.ts#waterToolEntries` · `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` · `src/farmbench/engine/scoring.ts#waterRightCapitalCents`.

## Resolved since prior audit

- **RS-01 / WATER-C (surface drought cutoff on a held right) — resolved.** `checkIrrigationFeasibility` (`water-rights.ts:824-830`) and `applyIrrigateCompletion` (`water-rights.ts:1801-1806`) both pass `right.sourceType` into `wellCapacityMm`, which delegates to `waterSourceDroughtAvailability` via `droughtAvailabilityForSource` (`water-rights.ts:150-159`). The previously reported omission is gone.
- **WATER-B (re-purchase resets annual usage) — resolved.** `acquireWaterRight` (`water-rights.ts:330`) carries `Math.min(priorRight?.usedMl ?? 0, source.annualLimitMl)`.
- **WATER-D (expiry not observable) — resolved.** `fieldDecisionProjection` publishes `expiresYearIndex`, refines `NO_WATER_RIGHT` to `WATER_RIGHT_EXPIRED`, and maps it to a sentence plus `buy_water_right` enabling tool (`observe-alerts.ts:3833-3881`).
- **WF-02 — resolved** (`fieldSetbackDistancesFromFeatures`, `water-rights.ts:1503`; `set_field_setbacks` tool).
- **RESOLVED-1/2/4 hold** — burst feasibility, live `frostGuardActiveOn`, and wired `applyWinteriseCompletion` (grep verified).
- **RS-02 / WATER-A — still open** (re-verified below as RS-02).
