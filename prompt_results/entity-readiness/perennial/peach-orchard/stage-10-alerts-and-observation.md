# Stage 10 — Alerts and observation

**Verdict: fully functional.** Evidence class: `source-verified`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_perennial_status` (phase `'*'`, read-only), `get_perennial_profiles`, and field observation slice. |
| Reachable | Pass | No gating; alerts and view are computed from persisted blocks. |
| Executed | Pass | `perennialBlockAlerts` fan-in called from `observe-views.ts`; status calls it directly. |
| Effective | Pass | Alerts disclose windows, lateness, next open day and enabling tool; view discloses age/load/bearing. |
| Observable | Pass | `perennial:prune:<fieldId>`, `perennial:thin:<fieldId>`, frost, disease, harvest and payback alerts. |
| Settled | Pass | Observation-only; no settlement side effects. |
| Repeatable | Pass | Derived from persisted stamps, so replay yields identical alerts. |

## Complete trace

- **Alerts:** `perennialBlockAlerts` (`engine/perennial-blocks.ts:1648–1785`) emits:
  - `perennial:prune:<fieldId>` — `severity: late > 30 ? 'high' : 'medium'`,
    `expectedWindow {startDay, endDay}`, `nextOpenDay`/`nextOpenYearIndex`,
    `enablingTool: 'prune_perennial_block'` (1678–1701).
  - `perennial:thin:<fieldId>` — `severity: late > 30 ? 'medium' : 'low'`,
    `enablingTool: 'thin_perennial_fruit'` (1702–1717).
  - `perennial:frost:<fieldId>` / `perennial:disease:<fieldId>` /
    `perennial:harvest:<fieldId>` with paid prune / removal / harvest enabling tools
    (1718–1782).
  - `daysPastWindow` (1621–1627) and `nextWindowOpen` (1634–1645) handle wrap-around
    windows; `noticeEnablingTool` maps `perennial:*` ids to `get_perennial_status`
    (`observe-alerts.ts:4591`).
  - Fan-in at `observe-views.ts:5049`, plus `perennialPaybackAlerts`
    (`observe-alerts.ts:1112–1136`).
- **Observation:** `buildObservation` field slice declares `perennialBlock`
  (`observe.ts:1185–1201`) with `cropId`, `ageYears`, `yearsToBearing`,
  `nextHarvestYearIndex`, `horizonYears`, `bearsWithinHorizon`, `cropLoadPct`,
  `targetCropLoadPct`, `lastPruneYearIndex`, `lastThinYearIndex`, `enablingTool`,
  `basis: 'advisory-projection'`, `settlementInput: false`, `projectedFields`.
  Projected from `perennialBlockView` (`observe-alerts.ts:3901–3929`).
- **Status tool:** `get_perennial_status` (registry 609–705) publishes each block verbatim
  plus training factors, `yearsToBearing`, salvage, realizable value, establishment cost,
  `costVsRealizableValue`, `paybackBeyondHorizon`, warning, alert count and horizon warning.
- **Profiles tool:** `get_perennial_profiles` (553–607) publishes care windows, costs,
  yield/price bands, `noMonetizationPath`, `inHorizonSaleOutlet`, years to bearing,
  training factors and owner-hour gate disclosure.
- **Care-window disclosure:** tool results for prune/thin include `expectedWindow`,
  `windowOpen` and `nextOpenDay` (`registry/perennial-blocks.ts:109–134`).
- **Evidence class:** source-verified for the live callers; no runtime probe of a rendered
  observation.
