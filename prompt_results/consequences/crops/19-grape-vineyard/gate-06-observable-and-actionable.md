# Gate 6 — Observable and actionable

**Verdict: Partial.** Alerts, ids, windows and enabling tools are published before irreversible loss, but the thin alert's "late" arithmetic is wrong before the window opens and `nextTool` can name a tool that will reject. Evidence class: **source-verified**; runtime not probed.

## Trace tuple

| Tuple item | Source |
|---|---|
| Public tool / action + schema | `get_perennial_status` (phase `*`, read-only), `get_perennial_profiles` (`*`), `get_field_status` (`*`), `get_observation` / `buildObservation`; enabling actions `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `remove_perennial_block` |
| Registration / availability predicate | read tools always available; actions `M/A/E` + owner-hour |
| Handler | `get_perennial_status` map (registry lines 639–734); `perennialBlockView` (1523); `perennialBlockAlerts` (1872); `perennialPaybackAlerts` (`observe-alerts.ts:1346`) |
| Engine mutation | none (read) |
| Scheduler / Night caller | `observe-views.ts:7612` folds `perennialBlockAlerts(state)` and `perennialPaybackAlerts(state)` into the observation alert list; `observe-alerts.ts:4372` publishes the block card |
| Persisted state | reads the persisted care/frost/disease/harvest stamps |
| Observation / alert | see table below |
| Recovery action | every alert carries `enablingTool` and `expectedWindow` |
| Buyer / disposal gate | not applicable (harvest alert only points at `harvest_perennial_block`) |
| Ledger / NAV settlement | none (advisory projection: `perennialPaybackAlerts` sets `basis: 'advisory-projection'`, `settlementInput: false`) |
| Evidence | source-verified |

## Published alerts (`perennialBlockAlerts`, `perennial-blocks.ts:1872-2009`)

| Alert id | Trigger | Severity | expectedWindow | nextOpenDay | enablingTool |
|---|---|---|---|---|---|
| `perennial:prune:<fieldId>` | `lastPruneSeasonStartYear !== careSeasonStartYear(day)` | `late > 30 ? 'high' : 'medium'` | `{startDay:345,endDay:60}` | `nextWindowOpen` (345) | `prune_perennial_block` |
| `perennial:thin:<fieldId>` | `lastThinYearIndex !== yearIndex` | `late > 30 ? 'medium' : 'low'` | `{startDay:110,endDay:170}` | `nextWindowOpen` (110) | `thin_perennial_fruit` |
| `perennial:frost:<fieldId>` | `frostInjuryPct > 0` | `>=50 ? 'high' : 'medium'` | dormant window | `nextWindowOpen` | `prune_perennial_block` |
| `perennial:disease:<fieldId>` | `diseasePressurePct > 0` | `>=50 ? 'high' : 'medium'` | 1..365 | `day` | `remove_perennial_block` |
| `perennial:harvest:<fieldId>` | bearing age, no real harvest, `day > thinEndDay` | `'medium'` | `{startDay:170,endDay:365}` | 170 | `harvest_perennial_block` |
| `perennial:<fieldId>:payback` (`observe-alerts.ts:1346`) | block present and (juvenile or realizable ≤ establishment) | `yearsToBearing > 0 ? 'medium' : 'low'` | — | — | resolved to `get_perennial_status` by `noticeEnablingTool` → `salesAlertEnablingTool` (`observe-alerts.ts:5959`) |

`get_perennial_status` publishes per block: full block state, `trainingSystemYieldFactor`/`CostFactor`, `yearsToBearing`, `salvageValueCents`, `realizableValueCents`, `establishmentCostCents`, `costVsRealizableValue`, `realizableValueMinusEstablishmentCostCents`, `paybackBeyondHorizon`, a `warning`, plus `alerts: perennialBlockAlerts(state).length` and a horizon warning. `get_perennial_profiles` publishes `noMonetizationPath: true` and `inHorizonSaleOutlet: null` for grape.

`perennialBlockView` publishes `pruneWindowOpen`, `pruneNextOpenDay`, `pruneNextOpenYearIndex`, `pruneDue`, `thinWindowOpen`, `thinNextOpenDay`, `thinNextOpenYearIndex`, `thinDue`, `bearing`, `nextHarvestYearIndex`, `horizonYears`, `bearsWithinHorizon`, `chillRequiredHours`, `chillAccumulatedHours`, `frostInjuryPct`, `standHealthPct`, `diseasePressurePct`, `lastPruneYearIndex`, `lastThinYearIndex`, `nextTool`, and a removal preview.

## Defects found

1. **Bogus "late" count before the window opens (F7).** `daysPastWindow` (`perennial-blocks.ts:1849-1855`) for a non-wrap window returns `365 - end + day` when `day < start`. On day 1 a grape block's thin alert reads "needs fruit thinning (days 110-170); 196 day(s) late" and severity is promoted to `medium` although the window has not opened. `nextOpenDay` is correctly 110 in that case. A correct pre-window alert should say "opens in N days" with `low` severity. The prune (wrap) alert correctly reports `day - 60` in the summer gap (e.g. day 200 → 140 days late, high).
2. **`nextTool` can name a rejecting tool (F12).** `perennialBlockView.nextTool` (`perennial-blocks.ts:1582-1596`) checks `pruneDue` before checking whether the dormant window is open, so on day 100 a never-pruned block is told `prune_perennial_block` which will return `PRECONDITION_FAILED`; the same applies to `thin_perennial_fruit` outside days 110–170.
3. **`get_perennial_status` hides the alert rows.** It returns only `alerts: number`, not the id/window/severity/enablingTool rows that `get_observation` publishes; the `perennial:` alerts do resolve their `enablingTool` to `get_perennial_status`.
4. **`nextOpenDay` in the alert is the window start even while the window is open** (e.g. an overdue prune on day 350 reports `nextOpenDay: 345`), whereas `perennialBlockView` nulls `pruneNextOpenDay` while open. A low-severity inconsistency; `get_observation` remains actionable because the enabling tool and expected window are still correct.

## Gate verdict

- Observable and actionable: **Partial** — every failure class has an alert with the field id, window and enabling tool before loss, but the thin alert's late arithmetic and `nextTool` mislead a reader about timing.

