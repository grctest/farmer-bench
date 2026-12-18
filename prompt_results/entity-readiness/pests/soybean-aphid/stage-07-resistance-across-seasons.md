# Stage 7 — Resistance across seasons

**Verdict: Fully functional.** Live resistance compounding and cross-year carry
exist in `agronomy.ts` and the spatial path; the multi-season projection helper is
correctly advisory-only. Evidence class: **source-verified** (static; no runtime probe).

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed — constants present | Pass | `application-constraints.ts#RESISTANCE_SAME_MODE_TRIP:1774` (=2), `#RESISTANCE_UNDERDOSE_INCREMENT:1777` (=0.15), `+0.05` tank-mix (1804), cap 0..1 (1805) | source-verified |
| Formula | Pass | `application-constraints.ts#resistanceFactorAfterSpray:1785–1806`: under-dose +0.15, same-mode streak ≥2 adds `0.1×(streak−1)`, tank-mix +0.05 | source-verified |
| Live caller — whole field | Pass | `agronomy.ts#fieldMoaResistance:623–732` calls it at 669 (prior years) and 720 (current year); fed into `fieldPestQuality` at `agronomy.ts:1713` | source-verified |
| Live caller — spatial | Pass | `spatial-nutrients-spray-health.ts:860` calls `resistanceFactorAfterSpray` | source-verified |
| Advisory separation | Pass | `pests.ts#projectResistanceTrajectory:1294–1329` has no `src/farmbench` caller (only tests); `lat.md/precision-agronomy.md:53` labels it hypothetical | source-verified |
| Cross-season persistence | Pass | `priorYearSpraysByMode:531–567` reads completed orders from earlier `yearIndex`; streak resets at year boundary (640–644); carried into current year map (628–675) | source-verified |
| Observable | Pass | `observe-alerts.ts:4006–...` publishes same-mode resistance and last spray; `priorYearResistanceAdvisory:582–613` reports missing label/tank-mix metadata advisory | source-verified |
| Settled / durable | Pass | Resistance derived from persisted completed work orders; bounded by `invariants.ts#assertFieldChemicalState:714–717`; replay deterministic | source-verified |
| Repeatable / economical | Not probed | no two-season fixed-seed run (SA-05) | source-verified (limitation) |

## Complete trace

- **Public tool/action and schema:** `spray_field` records the product mode
  (`field-work-resistance.ts#withRecordedSprayMode:37–70`); `scout_field` and
  `get_field_status` publish the persisted factor; no caller can set resistance.
- **Registration and availability:** engine helpers only; no tool registration
  for resistance, so no shadow entry.
- **Handler:** `fieldMoaResistance` rebuilds per-mode factor from completed spray
  work orders in completion order, applying `sprayResistanceFlags` (under-dose,
  tank-mix) and mechanical-weed relief (`MECHANICAL_RESISTANCE_RELIEF_PER_PASS`,
  645–657/692–704), returning the peak across modes (727–731).
- **Engine mutation:** no separate resistance state field; it is derived from
  work orders, then applied as `sprayResistance` to the post-spray quality reset
  (`agronomy.ts:1078–1082`: efficacy `max(0.5, 1 − min(0.5, resistance))`), so
  repeated same-mode spraying leaves more crop damage — a real penalty on soybean.
- **Scheduler/Night caller:** `tick.ts` night agronomy reads `fieldMoaResistance`
  (1713); `field-work-resistance.ts#sprayResistanceDecision:31–34` blocks a booking
  at `SPRAY_RESISTANCE_GATE = 0.9` (25, 256–...); `invariants.ts:714` reads it.
- **Persisted state and invariants:** `effectData.modeOfAction`, `rateLPerAcre`
  and tank-mix flags on completed orders; resistance bounded 0..1.
- **Observation/alert:** `observe-alerts.ts:4010–...` field decision block with
  `settlementInput` basis where applicable; spray booking refusal `RESISTANCE_LIMIT`.
- **Ledger/NAV settlement:** resistance changes crop quality/NAV indirectly via
  the harvest lot; it does not mint cash or a second ledger posting.
- **Exact source symbols:** `application-constraints.ts#resistanceFactorAfterSpray:1785`,
  `#RESISTANCE_SAME_MODE_TRIP:1774`, `#RESISTANCE_UNDERDOSE_INCREMENT:1777`;
  `agronomy.ts#fieldMoaResistance:623`, `#priorYearSpraysByMode:531`, `:1713`;
  `spatial-nutrients-spray-health.ts:860`; `pests.ts#projectResistanceTrajectory:1294`;
  `field-work-resistance.ts#sprayResistanceDecision:31`.

## Honest gap

`projectResistanceTrajectory` remains advisory-only (SA-04 Low): no cross-season
projection reaches settlement. The live current-season and prior-year penalty is
`fieldMoaResistance`, which is a real, persisted consequence. `priorYearResistanceAdvisory`
explicitly labels an advisory reason when historical label/tank-mix metadata is
absent (`agronomy.ts:593–609`), so the gap is disclosed rather than hidden.
