# Stage 10 - Alerts and observation

Verdict: **Partially functional**. Alerts and the block card exist, but the window arithmetic reports false lateness (M-01), a stale `nextOpenDay` while open (L-01), and a `nextTool` that can name an out-of-window action (M-02) - the last is especially costly for the one-year entity because the only in-run thin window is easy to miss.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Alerts in observation (`observe-views.ts:4399`); block view (`observability.ts:580-586`). |
| Reachable | pass | Iterates every block (`perennial-blocks.ts:1674-1784`). |
| Executed | pass | Prune (`:1679-1702`), thin (`:1703-1718`), frost (`:1719-1742`), disease (`:1743-1761`), harvest (`:1762-1783`). |
| Effective | partial | Lateness/next-window metadata from `daysPastWindow` (`:1622-1628`) and `nextWindowOpen` (`:1635-1646`) is wrong in the cases below. |
| Observable | pass | Alerts carry window/next-open/enabling tool (`:1692-1701`, `:1708-1717`, `:1729-1741`, `:1751-1760`, `:1773-1782`); block card `:1567-1602`. |
| Settled | n/a | Derived views. |
| Repeatable | pass | Pure functions. |

## Trace

- Prune alert: `perennial:prune:<fieldId>`, window 340-60, severity `late > 30 ? high : medium`, enabling `prune_perennial_block` (`perennial-blocks.ts:1690-1701`).
- Thin alert: `perennial:thin:<fieldId>`, window 90-150, severity `late > 30 ? medium : low`, enabling `thin_perennial_fruit` (`:1706-1717`).
- Lateness: `daysPastWindow` (`:1622-1628`); pre-start plain-window day returns `365 - end + day` (`:1625`).
- Next opening: `nextWindowOpen` (`:1635-1646`), `nextOpenDay: startDay` (`:1643`).
- Block card: `perennialBlockView` (`:1528-1603`); `nextTool` (`:1581-1596`).
- Advisory labels: `observe.ts:3533-3536`.
- Payback alert: `perennialPaybackAlerts` (`observe-alerts.ts:1033-1063`).

## Findings

- **M-01** (Medium): false lateness/inflated severity.
- **M-02** (Medium): out-of-window `nextTool`.
- **L-01** (Low): stale `nextOpenDay` while open.

## Not verified

- Rendered observation: **runtime not re-probed**.
