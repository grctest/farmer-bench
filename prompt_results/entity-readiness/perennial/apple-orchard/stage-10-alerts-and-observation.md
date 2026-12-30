# Stage 10 — Alerts and observation

## Scope

Verify `perennialBlockAlerts` emits `perennial:prune:<fieldId>` /
`perennial:thin:<fieldId>` with severity `late > 30 days` and enabling tools
`prune_perennial_block` / `thin_perennial_fruit`, and that `buildObservation`
surfaces the block's age, load, prune/thin due dates and next tool.

## Design intent (docs)

`lat.md/crops.md` L146–148: `perennialBlockAlerts` surfaces overdue care;
`perennialBlockView` puts block age, crop load and the next tool on the compact
field status.

## Trace

- **Alerts:** `perennialBlockAlerts`
  (`src/farmbench/engine/perennial-blocks.ts` L1872–1980):
  - For each block: if `lastPruneSeasonStartYear !== careSeasonStartYear`, emit
    `id: perennial:prune:<fieldId>`, `kind: 'event'`, `severity` = `high`
    when `daysPastWindow > 30` else `medium`, `expectedWindow` = profile
    dormancy window, `nextOpenDay`/`nextOpenYearIndex` from `nextWindowOpen`,
    `enablingTool: 'prune_perennial_block'` (L1897–1936).
  - If `lastThinYearIndex !== yearIndex`, emit `id: perennial:thin:<fieldId>`,
    severity `medium` when late > 30 else `low`,
    `enablingTool: 'thin_perennial_fruit'` (L1937–1962).
  - Additional alert types: `perennial:frost:<fieldId>` (enabling
    `prune_perennial_block`), `perennial:disease:<fieldId>` (enabling
    `remove_perennial_block`), `perennial:harvest:<fieldId>` (enabling
    `harvest_perennial_block`) (L1963–1980).
  - `daysPastWindow` (L1850–1857) understands the wrap window 350–70.
- **Alert fan-in:** `perennialBlockAlerts(state)` is spread into the single
  alert list in `src/farmbench/engine/observe-views.ts` L7612; the explicit
  `enablingTool` on each alert is preserved.
- **Observation:** `buildObservation` (`src/farmbench/engine/observe.ts`) per-
  field observation comes from `observe-alerts.ts` L4372–4450, which calls
  `perennialBlockView(state, field)` and publishes `cropId`, `ageYears`,
  `yearsToBearing`, `bearingYearIndex`, `nextHarvestYearIndex`, `horizonYears`,
  `bearsWithinHorizon`, `cropLoadPct`, `targetCropLoadPct`, `trainingSystem`,
  training yield factor, chill fields, `bearing`, `netBookValueCents`,
  `structureValueCents`, `standHealthPct`, `diseasePressurePct`,
  `frostInjuryPct`, `lastPruneYearIndex`, `lastThinYearIndex`,
  `pruneStartDay`/`pruneEndDay`, `pruneWindowOpen`, `pruneNextOpenDay`,
  `pruneNextOpenYearIndex`, `pruneDue`, the matching `thin*` fields,
  `paybackYears`, `paybackBeyondHorizon`, `removal` preview, and
  `enablingTool: block.nextTool`. The projection is labelled
  `basis: 'advisory-projection'`, `settlementInput: false`.
- **Next tool rule:** `perennialBlockView` L1758–1773 chooses
  `prune_perennial_block` when prune is due, else `thin_perennial_fruit` when
  thin is due, else `harvest_perennial_block` when bearing and not yet
  harvested, else `end_day`.
- **Payback alert:** `perennialPaybackAlerts` (`observe-alerts.ts`
  L1343–1387) adds `perennial:<fieldId>:payback` for blocks whose bearing or
  payback exceeds the run horizon; `buildObservation` includes
  `perennialPayback` (source reference at L6270).
- **Observation data direction:** `PERENNIAL_PROFILES` is published in the
  catalogue section of `observe.ts` L543–550.

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Prune alert id, severity, enabling tool | `perennial-blocks.ts` L1897–1936 | source-verified |
| Thin alert id, severity, enabling tool | L1937–1962 | source-verified |
| Wrap-aware late days | L1850–1857 | source-verified |
| Alert fan-in | `observe-views.ts` L7612 | source-verified |
| Observation block fields incl. due dates/next tool | `observe-alerts.ts` L4372–4450 | source-verified |
| Next-tool precedence | `perennial-blocks.ts` L1758–1773 | source-verified |
| Payback alert | `observe-alerts.ts` L1343–1387 | source-verified |
| Advisory label | `observe-alerts.ts` L4437 | source-verified |

## Gate checklist

- Observable: PASS — all required state and next actions are exposed.
- Actionable: PASS — each alert names the enabling tool and window.
- Recoverable: PASS — alerts are recomputed from persisted state.

## Outcome

**Functional**. No finding.

Evidence class: `source-verified`. Runtime: not re-probed.

