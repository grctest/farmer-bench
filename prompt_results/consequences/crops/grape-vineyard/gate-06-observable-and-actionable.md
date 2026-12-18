# Gate 6 — Observable and actionable (grape vineyard)

Run identity: seed `1`, `realism_v1`, opening `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. No runtime probe authorized.

**Verdict: Partial.** Perennial alerts carry stable ids, expected windows, next opening and registered enabling tools, and the block view states bearing against horizon. But one status field can name a tool that is guaranteed to reject, the payback alert has no enabling tool, and `get_perennial_status` publishes only an alert count.

## Trace tuple

| Element | Value | Evidence |
|---|---|---|
| Public tool/action and schema | `get_perennial_status` (`*`, read-only), `get_perennial_profiles` (`*`, read-only), `get_field_status` (observability, `*`), `get_observation` | source-verified |
| Registration / availability predicate | Phase `*`; read-only; no state predicate | source-verified: `registry.ts#availableToolsForState`, `isAgentAdmitted` |
| Handler | `registry/perennial-blocks.ts` invoke closures; `registry/observability.ts:578-582` for `get_field_status` | source-verified |
| Engine mutation | None: all reads | source-verified |
| Scheduler / Night caller | `perennialBlockAlerts` is fanned into `buildObservation` every round (`observe-views.ts:5049`) | source-verified |
| Persisted state | Reads block stamps, history, structure resale, field marks | source-verified |
| Observation / alert | `perennial:prune:<fieldId>`, `perennial:thin:<fieldId>`, `perennial:frost:<fieldId>`, `perennial:disease:<fieldId>`, `perennial:harvest:<fieldId>`; `perennial:<fieldId>:payback`; field `perennialBlock` view | source-verified |
| Recovery action | Each alert names one: `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `remove_perennial_block` | source-verified |
| Buyer / disposal gate | Not on the observation path | n/a |
| Ledger / NAV settlement | None: observation-only | source-verified |
| Exact source symbols | `perennialBlockAlerts`, `daysPastWindow`, `nextWindowOpen`, `perennialBlockView`, `perennialPaybackAlerts`, `get_perennial_status` | source-verified |
| Evidence class | source-verified | — |

## Alert inventory (grape windows: prune 345–60 wrap, thin 110–170)

| Alert id | Fires when | expectedWindow | nextOpenDay / nextOpenYearIndex | enablingTool | Severity |
|---|---|---|---|---|---|
| `perennial:prune:<fieldId>` | prune season stamp ≠ current care season | 345 / 60 | `startDay`; next year only when a plain window fully passed | `prune_perennial_block` | `high` if late > 30 else `medium` |
| `perennial:thin:<fieldId>` | `lastThinYearIndex ≠ yearIndex` | 110 / 170 | 110, same year until it passes | `thin_perennial_fruit` | `medium` if late > 30 else `low` |
| `perennial:frost:<fieldId>` | `frostInjuryPct > 0` | dormant window | dormant start | `prune_perennial_block` | `high` ≥ 50 else `medium` |
| `perennial:disease:<fieldId>` | `diseasePressurePct > 0` | 1 / 365 | today | `remove_perennial_block` | `high` ≥ 50 else `medium` |
| `perennial:harvest:<fieldId>` | bearing age, no real record, day > 170 | 170 / 365 | 170, same year | `harvest_perennial_block` | `medium` |
| `perennial:<fieldId>:payback` | not bearing, or realizable ≤ establishment | n/a | n/a | **none** | `medium` if juvenile else `low` |

## Gate-specific findings

1. **`perennialBlockView.nextTool` can name an out-of-window tool.** It returns `prune_perennial_block` whenever the prune season stamp differs, and `thin_perennial_fruit` whenever the thin year stamp differs, without checking `inWindow`. On day 100 of a never-pruned grape block (`dormant 345–60` closed until day 345), `prune_perennial_block` necessarily returns `PRECONDITION_FAILED`. The same happens for thin on day 1 or day 200 (`thin 110–170`). The code comment only claims to avoid a guaranteed `NOT_BEARING` rejection for juveniles. Fix: gate each branch on `inWindow` and fall through to `end_day` or the next opening.
2. **The payback alert has no enabling tool.** `perennialPaybackAlerts` builds `perennial:<fieldId>:payback` with only a message. Fix: set `enablingTool: 'get_perennial_status'` (or `establish_perennial_block` for a not-yet-established plan).
3. **`get_perennial_status` publishes `alerts: <count>` only.** The agent sees that two alerts exist but not which, the window or the late days; it must call `get_observation` or `get_field_status`. Fix: include the `perennialBlockAlerts(state)` rows beside the count.
4. **Juvenile blocks get the same care alerts.** In years 0–1 a grape harvest is impossible, yet prune/thin alerts push paid actions (82,000¢/acre per year if both are done) with no settlement path that year. Fix: gate the care alerts on bearing age or state the growth rationale.
5. **Alert truncation.** Alerts enter the bounded prompt slice after higher-priority families; the `high` prune/frost rows survive better than `low` thin rows. That is the intended severity ordering, not a defect, but a low thin alert can be dropped on a busy day.

## Earliest actionable disclosure before irreversible loss

- Before establishment: `get_perennial_profiles` states `bearingAgeYears: 3`, `noMonetizationPath: true`, `inHorizonSaleOutlet: null` for grape. `get_perennial_status` warns `paybackBeyondHorizon`.
- Before a bearing-year harvest is missed: `perennial:harvest:<fieldId>` from day 171.
- Before frost-damaged bearing: `perennial:frost:<fieldId>` after the first cold Night, with the paid prune recovery.
- The thin alert is present but, per gate 3, not backed by a pending penalty.
