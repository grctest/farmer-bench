# Stage 10 — Alerts and observation

## Scope

Verify `perennialBlockAlerts` emits `perennial:prune:<fieldId>` /
`perennial:thin:<fieldId>` with severity `late > 30 days` and enabling tools
`prune_perennial_block` / `thin_perennial_fruit`, and that `buildObservation`
surfaces the block's age, load, prune/thin due dates and next tool.

## Design intent (docs)

`lat.md/crops.md` L146–150: `perennialBlockAlerts` surfaces overdue care;
`perennialBlockView` puts block age, crop load and the next tool on the compact
field status. `lat.md/invariants.md` L23: block bounds.

## Trace

- **Alert authority:** `perennialBlockAlerts(state)` in
  `engine/perennial-blocks.ts` L1872–2009.
- **Prune alert (L1903–1925):**
  `id: perennial:prune:${field.id}`, `kind: 'event'`, `severity: late > 30 ?
  'high' : 'medium'`, `expectedWindow: { startDay: 340, endDay: 60 }` (strawberry),
  `nextOpenDay`/`nextOpenYearIndex` from `nextWindowOpen`,
  `enablingTool: 'prune_perennial_block'`. Emitted when
  `lastPruneSeasonStartYear !== careSeasonStartYear(...)`.
- **Thin alert (L1926–1943):**
  `id: perennial:thin:${field.id}`, `severity: late > 30 ? 'medium' : 'low'`,
  `expectedWindow: { startDay: 90, endDay: 150 }`,
  `enablingTool: 'thin_perennial_fruit'`; emitted when
  `lastThinYearIndex !== yearIndex`.
- **Other alerts:** `perennial:frost:<fieldId>` (winter injury, L1944–1970),
  `perennial:disease:<fieldId>` (L1974–1992; dead in-season — F-02),
  `perennial:harvest:<fieldId>` (no real harvest after `thinEndDay`,
  L1994–2007).
- **Late-day bug:** `daysPastWindow(day, 90, 150)` on day 1 returns
  `365 − 150 + 1 = 216` → the thin alert says "216 day(s) late" while
  `nextOpenDay: 90`; F-05.
- **Observation path:** `buildObservation` (observe.ts L5509) attaches
  `fieldDecisionProjection(...)` (observe-alerts.ts L3856, called at
  observe.ts L6153). Its `perennialBlock` block (L4372–4452) publishes
  `cropId`, `ageYears`, `yearsToBearing`, `bearingYearIndex`,
  `nextHarvestYearIndex`, `horizonYears`, `bearsWithinHorizon`, `cropLoadPct`,
  `targetCropLoadPct`, `trainingSystem`, `trainingSystemYieldFactor`,
  `chillRequiredHours`, `chillAccumulatedHours`, `bearing`,
  `netBookValueCents`, `structureValueCents`, provisional fields,
  `standHealthPct`, `diseasePressurePct`, `frostInjuryPct`,
  `lastPruneYearIndex`, `lastThinYearIndex`, `biennialStrengthPct`,
  `pruneStartDay`/`EndDay`/`Open`/`NextOpenDay`/`NextOpenYearIndex`/`Due`,
  `thinStartDay`/`EndDay`/`Open`/`NextOpenDay`/`NextOpenYearIndex`/`Due`,
  `establishmentCostCentsPerAcre`, `bearingGrossRevenueCentsPerAcre`,
  `paybackYears`, `paybackBeyondHorizon`, `removal`, and
  `enablingTool: block.nextTool` (L4436).
- **Alert merge:** `observe-views.ts` L7612 spreads `perennialBlockAlerts(state)`
  into the observation alert fan-in, alongside `perennialPaybackAlerts`
  (`observe-alerts.ts` L1343).
- **`nextTool` ordering (block view L1747–1765):** prune due → prune;
  else thin due → thin; else `bearing && !harvestedThisYear` → harvest;
  else `end_day`.
- **Observation type:** `observe.ts` L1672–1730 declares the `perennialBlock`
  fields and the advisory-projection list (L5848–5851) for
  `yearsToBearing`, `nextHarvestYearIndex`, `horizonYears`,
  `bearsWithinHorizon`.

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Prune alert id/severity/enabling tool | `perennial-blocks.ts` L1903–1925 | source-verified |
| Thin alert id/severity/enabling tool | L1926–1943 | source-verified |
| `late > 30` thresholds | L1915, L1938 | source-verified |
| Pre-window late bug (day 1 → 216) | `daysPastWindow` L1845–1856 | source-verified → F-05 |
| `buildObservation` surfaces block fields + next tool | `observe.ts` L6153; `observe-alerts.ts` L4372–4452 | source-verified |
| Alerts included in observation fan-in | `observe-views.ts` L7612 | source-verified |
| Payback alert | `observe-alerts.ts` L1343–1373 | source-verified |
| Observation type fields present | `observe.ts` L1672–1730 | source-verified |

## Gate checklist

- Exposed: PASS.
- Reachable: PASS — alerts computed from state each observation.
- Executed: PASS.
- Effective: PARTIAL — alerts actionable, but the pre-window "late" message is
  wrong (F-05) and the disease alert has no producer (F-02).
- Observable: PASS — full block view attached.
- Recovery: enabling tools named.

## Outcome

**Partially functional.** Findings F-05 (pre-window late misreport), F-06
(realizable value optimistic), F-08 (readout drift). Evidence class:
`source-verified`. Runtime: not re-probed.

