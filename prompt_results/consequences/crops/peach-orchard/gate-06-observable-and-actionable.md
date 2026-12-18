# Gate 6 — Observable and actionable

**Verdict: PARTIAL.** The block is observable with ids, windows, severity and enabling tools, but two
disclosures are wrong and the single in-horizon bearing day is not disclosed at all.

## Trace tuple

| Field | Detail |
|---|---|
| Public tool/action and schema | `get_perennial_status` (read-only, no schema, phase `*`); `get_perennial_profiles`; `get_field_status`; `get_observation`. |
| Registration / availability predicate | Registered in `perennialBlockToolEntries` and `observabilityToolEntries`; phase `*`; no state predicate. |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`; `observability.ts#getFieldStatus`. |
| Engine mutation | None (read-only). |
| Scheduler / Night caller | `perennialBlockAlerts` and `perennialPaybackAlerts` are folded into `buildObservation` every round; `perennialBlockView` is inside each field read. |
| Persisted state | Read-only over block/field/structure state. |
| Observation / alert | `perennial:prune:<fieldId>` (severity `high` when > 30 days late, else `medium`), `perennial:thin:<fieldId>` (`medium` when > 30 days late, else `low`), `perennial:frost:<fieldId>` (high ≥ 50% injury), `perennial:disease:<fieldId>` (unreachable), `perennial:harvest:<fieldId>` (only after day 150), `perennial:<fieldId>:payback`. |
| Recovery action | Each alert names `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block` or `remove_perennial_block`; payback names none. |
| Buyer / disposal gate | N/A for observation. |
| Ledger / NAV settlement | N/A. |
| Exact source symbols | `perennialBlockAlerts`, `perennialBlockView`, `daysPastWindow`, `nextWindowOpen`, `perennialPaybackAlerts`, `buildObservationTail`, `noticeEnablingTool`. |
| Evidence class | source-verified. |

## Alert inventory (peach)

| Alert id | Trigger | Severity | Window fields | Enabling tool |
|---|---|---|---|---|
| `perennial:prune:F-001` | prune season stamp absent | `high` if late > 30, else `medium` | `expectedWindow {350,60}`, `nextOpenDay`, `nextOpenYearIndex` | `prune_perennial_block` |
| `perennial:thin:F-001` | `lastThinYearIndex ≠ yearIndex` | `medium` if late > 30, else `low` | `{90,150}` | `thin_perennial_fruit` |
| `perennial:frost:F-001` | `frostInjuryPct > 0` | high ≥ 50, else medium | dormant window | `prune_perennial_block` |
| `perennial:disease:F-001` | `diseasePressurePct > 0` | high ≥ 50, else medium | `{1,365}` | `remove_perennial_block` |
| `perennial:harvest:F-001` | bearing age, no real record, `day > 150` | medium | `{150,365}` | `harvest_perennial_block` |
| `perennial:F-001:payback` | years-to-bearing > 0 or realizable ≤ establishment | medium if juvenile else low | none | **none** |

## Analysis

- **Good disclosure:** `get_perennial_profiles` publishes bearing age, care windows, costs, yield and
  price, `noMonetizationPath` and `yearsToBearing` per profile, so peach's multi-year nature is
  visible *before* commitment (P3-style pre-commitment is supported).
- **`get_perennial_status`** reports block fields, salvage, realizable value, establishment cost,
  `paybackBeyondHorizon` and a warning, plus `alerts` as a **count only**. It cannot tell the agent
  *which* block is overdue, the window, or the enabling tool; the observation does. (**P17**)
- **False lateness (P11).** `daysPastWindow` for a non-wrap window returns `365 − endDay + day` when
  `day < startDay`. On day 1 the thin alert reads "216 day(s) late" (365 − 150 + 1) even though the
  thin window opens on day 90; severity is already `medium`.
- **Wrong `nextOpenDay` (P19).** `nextWindowOpen` always returns `startDay`; while a wrap window is
  open (e.g. prune on day 10), it reports the next opening as day 350 instead of "open now".
- **Bearing day not disclosed (P5).** On yearIndex 2 day 1 (the only bearing day of a 730-day run):
  the harvest alert requires `day > 150`, and `perennialBlockView.nextTool` prefers
  `thin_perennial_fruit` (because `lastThinYearIndex ≠ yearIndex`) even though the thin window is
  closed until day 90. The agent is pointed at an impossible action and not at the available harvest.
- **Payback alert has no enabling tool (P20).** `perennialPaybackAlerts` sets no `enablingTool`; the
  natural tool is `get_perennial_status`.

## Gate-specific findings

- **P5 (High)** the sole bearing day is not disclosed.
- **P11 (Medium)** false lateness before a non-wrap window opens.
- **P17 (Medium)** status reports only an alert count.
- **P19 (Low)** `nextOpenDay` ignores an open wrap window.
- **P20 (Low)** payback alert names no enabling tool.
