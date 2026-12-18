# Gate 6 — Observable and actionable

**Gate:** `get_perennial_status`, `perennialBlockView`, `perennialBlockAlerts`, `get_perennial_profiles` and
`buildObservation` must disclose overdue care, windows, the provisional issue and enabling tools in time.
**Verdict: PASS with disclosure gaps (F8, F14).**

| Trace element | Record |
|---|---|
| Public tool/action and schema | `get_perennial_status` (150.8, `*`, read-only), `get_perennial_profiles` (150.85, `*`, read-only); `get_observation`, `get_field_status`, `get_notices` for the projected alerts. |
| Registration/availability predicate | Always available; no state gate. |
| Handler | `get_perennial_status.invoke` (blocks with stamps, salvage, realizable, payback beyond horizon, alert count), `get_perennial_profiles.invoke` (bearing age, windows, cost, yield/price, horizon outlet, provisional object), `perennialBlockAlerts` in the observation tail. |
| Engine mutation | None (reads). |
| Scheduler/Night caller | Alerts are computed per observation from state; frost/disease stamps are written at Night. |
| Persisted state | Reads `perennialBlock`, structures, clock. |
| Observation/alert | `perennial:prune:<fieldId>` (medium, high when >30 days late), `perennial:thin:<fieldId>` (low, medium when >30 days late), `perennial:frost:<fieldId>` (medium/high), `perennial:disease:<fieldId>` (medium/high), `perennial:harvest:<fieldId>` (medium, only after day 150), `perennial:<fieldId>:payback` (advisory). Each carries `expectedWindow`, `nextOpenDay`, `nextOpenYearIndex`, `enablingTool` (`prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `remove_perennial_block`). `perennialBlockView` is embedded in the field decision projection with `enablingTool: block.nextTool`. |
| Recovery action | The enabling tool in each alert. |
| Buyer/disposal gate | n/a (observation). |
| Ledger/NAV settlement | n/a (advisory labels; payback alerts carry `basis: 'advisory-projection'`, `settlementInput: false`). |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts`, `#perennialBlockView`; `src/farmbench/tools/registry/perennial-blocks.ts#get_perennial_status`, `#get_perennial_profiles`, `#careWindowData`; `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts`; `src/farmbench/engine/observe-views.ts#buildObservationTail`. |
| Evidence class | source-verified. |

## Evidence notes

- **In time?** Prune and thin alerts exist from day 1 and escalate after the window; the harvest alert appears only after the thin window (day 150), which is late for a block that could have been harvested earlier but still before the year closes. Frost/disease alerts appear as soon as the stamp exists.
- **Cause, severity, block id, deadline, enabling tool:** each alert names the field id, the crop, the window, the days late, and the tool. Severity follows `late > 30` for prune/thin and injury/disease ≥ 50 for the others.
- **Provisional issue:** `get_perennial_profiles` discloses `provisional: FAST_BEARING_PERENNIAL_PROVISIONAL` (issue `perennial-bearing-unverified`, limitation text). It does **not** disclose the 50% haircut or a haircuted realizable value; the profile row's `realizableValueCentsPerAcre` is unhaircut (F8).
- **Window metadata:** `nextOpenDay` is always the window start day, even while the window is open, and `careWindowData` ignores the next-year wrap; `nextOpenYearIndex` is correct only in the alerts (F14).
- **Status vs observation:** `get_perennial_status` publishes only the alert count, not the alert objects; the detailed alerts are in `get_observation`. An agent that calls only `get_perennial_status` sees a number, not the cause or deadline.
