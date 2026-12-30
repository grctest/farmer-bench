# Stage 10 — Alerts and observation

## Scope

Verify `perennialBlockAlerts` emits `perennial:prune:<fieldId>` /
`perennial:thin:<fieldId>` with severity `late > 30 days` and enabling tools
`prune_perennial_block` / `thin_perennial_fruit`, and that `buildObservation`
surfaces the block's age, load, prune/thin due dates and next tool.

**Verdict: pass.** The two care alerts exist with the right ids, windows,
severity steps and enabling tools, and the observation publishes the full
block card, including the next tool, from state.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| `perennial:prune:<fieldId>` alert | pass | source-verified | `perennial-blocks.ts:1913-1924` — id, window from the profile, `late = daysPastWindow(...)`, severity `late > 30 ? 'high' : 'medium'`, `enablingTool: 'prune_perennial_block'` |
| `perennial:thin:<fieldId>` alert | pass | source-verified | `:1926-1940` — same shape, severity `late > 30 ? 'medium' : 'low'`, `enablingTool: 'thin_perennial_fruit'` |
| Alert carries next-window data | pass | source-verified | `:1920-1922`, `:1936-1938` — `expectedWindow`, `nextOpenDay`, `nextOpenYearIndex` from `nextWindowOpen` (`:1858-1868`) |
| Additional block alerts (frost, disease, unharvested) | pass | source-verified | `:1942-2008` (`perennial:frost:`, `perennial:disease:`, `perennial:harvest:`) |
| Alerts enter `buildObservation` | pass | source-verified | `observe-views.ts:7612` spreads `perennialBlockAlerts(state)` into `alertFanIn`; `observe.ts:6549-6560` merges it into `alerts` |
| Payback alert also published | pass | source-verified | `observe-alerts.ts:1340-1372` `perennialPaybackAlerts` |
| `buildObservation` block view with age/load/due dates/next tool | pass | source-verified | `observe-alerts.ts:4372-4450` publishes `perennialBlock` (`cropId`, `ageYears`, `yearsToBearing`, `bearingYearIndex`, `nextHarvestYearIndex`, `horizonYears`, `bearsWithinHorizon`, `cropLoadPct`, `targetCropLoadPct`, `trainingSystem`, `bearing`, `netBookValueCents`, `structureValueCents`, `standHealthPct`, `diseasePressurePct`, `frostInjuryPct`, `lastPruneYearIndex`, `lastThinYearIndex`, `pruneStartDay/EndDay`, `pruneWindowOpen`, `pruneNextOpenDay`, `pruneDue`, `thinStartDay/EndDay`, `thinWindowOpen`, `thinNextOpenDay`, `thinDue`, `paybackYears`, `paybackBeyondHorizon`, `removal`, `enablingTool: block.nextTool`, `basis: 'advisory-projection'`, `settlementInput: false`, `projectedFields`) |
| Next tool is state-derived | pass | source-verified | `perennialBlockView` `:1758-1771` — prune if the current dormancy season is unstamped, else thin if the year is unstamped, else harvest if bearing and unharvested, else `end_day` |
| Field status read | pass | source-verified | `observability.ts:611-615` publishes `perennialBlock: perennialBlockView(state, field)` and `perennialQualityFactor` |
| Profile/status read summaries | pass | source-verified | `get_perennial_status` (`registry/perennial-blocks.ts:639-733`) publishes `blocks`, `alerts: perennialBlockAlerts(state).length` and a `horizonWarning` |

## End-to-end trace

| Trace element | Value |
|---|---|
| Public tool / action | none for alerts; observation surfaces them; read tools `get_perennial_status`, `get_perennial_profiles`, `get_field_status` |
| Schema | n/a (alert objects) |
| Availability predicate | n/a |
| Handler | n/a |
| Engine mutation | none (pure read) |
| Scheduler / Night caller | alerts evaluated every observation rebuild |
| Persisted state | read-only inputs: `perennialBlock.lastPruneSeasonStartYear`, `lastThinYearIndex`, `cropLoadPct`, `establishedYearIndex`, `yieldHistory` |
| Observation / alert | `alerts[]` on the observation, deduplicated by id (`mergeAlertsById`), sorted by priority; `perennialBlock` block on the field observation |
| Ledger / NAV settlement | none |
| Key symbols | `perennialBlockAlerts`, `perennialBlockView`, `perennialPaybackAlerts`, `buildObservation` |

## Notes

- The prompt's "severity late > 30 days" maps to the code's step: prune is
  medium and escalates to high after 30 late days; thin is low and escalates to
  medium. The enabling tools are exactly the prompt's two ids.
- `enablingTool` on the observation block is `block.nextTool`, which is the
  actionable next step rather than the raw overdue list.

## Evidence classes

- source-verified: every row above.
- runtime-probed: none.
- committed-artifact: `tests/unit/engine/perennial-blocks.test.ts`; not re-run.
