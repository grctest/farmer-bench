# Stage 10 - Alerts and observation

Verdict: **Partially functional**. Alerts are emitted with enabling tools and the block card exposes age, load, last care years and next tool, but the window arithmetic reports false lateness (M-01), a stale `nextOpenDay` while a window is open (L-01), and a `nextTool` that can name an out-of-window action (M-02).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Alerts are part of the observation payload (`observe-views.ts:4399`); block view is embedded per field (`observability.ts:580-586`). |
| Reachable | pass | `perennialBlockAlerts` iterates every live block (`perennial-blocks.ts:1674-1784`); no phase gate. |
| Executed | pass | Prune alert (`:1679-1702`), thin alert (`:1703-1718`), frost alert (`:1719-1742`), disease alert (`:1743-1761`) and harvest-due alert (`:1762-1783`) are all constructed from persisted block state. |
| Effective | partial | Severities and next-window metadata are computed from `daysPastWindow` (`:1622-1628`) and `nextWindowOpen` (`:1635-1646`), which mis-handle days before a plain window opens and days inside an open window (M-01, L-01). |
| Observable | pass | Every alert carries `expectedWindow`, `nextOpenDay`, `nextOpenYearIndex`, `enablingTool` (`:1692-1701`, `:1708-1717`, `:1729-1741`, `:1751-1760`, `:1773-1782`); the block card carries `ageYears`, `yearsToBearing`, `horizonYears`, `bearsWithinHorizon`, `cropLoadPct`, `standHealthPct`, `diseasePressurePct`, `lastPruneYearIndex`, `lastThinYearIndex`, `nextTool`, `nextHarvestYearIndex` (`:1567-1602`). |
| Settled | n/a | Alerts are derived views; no ledger movement. |
| Repeatable | pass | Pure functions of state. |

## Trace

- Prune alert: id `perennial:prune:<fieldId>`, window 350-70, severity `late > 30 ? high : medium`, enabling `prune_perennial_block` (`perennial-blocks.ts:1690-1701`).
- Thin alert: id `perennial:thin:<fieldId>`, window 100-160, severity `late > 30 ? medium : low`, enabling `thin_perennial_fruit` (`:1706-1717`).
- Lateness: `daysPastWindow` (`:1622-1628`). For a plain window it returns `365 - end + day` when `day < start` (`:1625`), so a day *before* the window is reported as late.
- Next opening: `nextWindowOpen` (`:1635-1646`) returns `nextOpenDay: startDay` unconditionally (`:1643`), even when the window is currently open.
- Block card: `perennialBlockView` (`:1528-1603`); `nextTool` (`:1581-1596`) chooses prune when the prune season is missing, then thin when this year's thin is missing, without checking whether either window is open.
- Observation labels: `perennialBlock.yearsToBearing`, `nextHarvestYearIndex`, `horizonYears`, `bearsWithinHorizon` are labelled advisory (`observe.ts:3533-3536`).
- Payback alert: `perennialPaybackAlerts` (`observe-alerts.ts:1033-1063`) compares realizable cents against establishment cents and states the horizon comparison.

## Findings

- **M-01** (Medium): false lateness / inflated severity before a plain window opens and for windows that closed before block establishment.
- **M-02** (Medium): block-card `nextTool` can name an out-of-window prune/thin.
- **L-01** (Low): alert `nextOpenDay` is the window start even while the window is open.

## Not verified

- Rendered observation on a live state: **runtime not re-probed**.
