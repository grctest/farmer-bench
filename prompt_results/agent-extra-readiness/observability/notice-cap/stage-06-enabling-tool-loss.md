# Stage 6 - Enabling-tool loss

## Contract

`lat.md/tools.md#Observations`: notices carry an enabling tool where one
applies, so a text-only agent can follow the notice to an action. Notices have
no severity field, so nothing guarantees a critical notice survives a cap.

## What works (source-verified)

- `NoticeState` has no enabling tool (`state/record-state.ts:33-43`); the
  observation derives it from the notice code via
  `engine/observe-alerts.ts#noticeEnablingTool` (3954-3972), which consults the
  code map, the sales-alert heuristic (3978+) and `resolveEnablingTool`
  (legacy alias mapping). The projected `NoticeObservation.enablingTool` is
  optional (`engine/observe.ts:1731-1743`).
- The engine splits notices into actionable (tool present) and passive
  (`observe-views.ts:4542-4550`), and passive notices only fill leftover room
  (4571-4575) - so below the cap, every actionable notice is kept.
- `enablingToolCoverageReport` gates notice hints at
  `noticeEnablingTool` (`tools.md#Tool contracts and perception`).

## What is broken or missing

- **N-02/N-03 (Medium):** above the cap, the only protected actionable
  notices are pond-related (`priorityIds`, `observe-views.ts:4552-4560`).
  There is no severity field, so a withdrawal, disease, biosecurity or cash
  notice can be pushed out by newer generic actionable notices or by an
  unbounded pond burst, losing its enabling tool from the view.
- **N-01 (High):** the prompt's `.slice(-25)` of the id-sorted list
  (`providers/prompt.ts:693-700`) can drop an actionable notice even though it
  carries an enabling tool, because the trim does not look at
  `enablingTool` or at the actionable/passive split.
- **N-04 (Low):** synthetic cold-exposure notices are appended with an
  enabling tool (`machineColdExposureComparator`), so they can also displace
  persisted actionable notices at the cap.

## Evidence

| Claim | Source |
| --- | --- |
| Tool derived from code | `observe-alerts.ts:3954-3997` |
| No severity | `state/record-state.ts:33-43`; `observe.ts:1731-1743` |
| Actionable split / passive fill | `observe-views.ts:4542-4550,4571-4575` |
| Pond-only protection | `observe-views.ts:4552-4560` |
| Id-tail prompt trim | `providers/prompt.ts:693-700` |

Whether a specific notice with a tool is lost in a seeded burst: **not
re-probed**.
