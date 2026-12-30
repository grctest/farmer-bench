# Stage 7 — Observation and alerts

**Scope.** Verify `get_options` and `buildObservation` disclose the position, its terms, next payment
or deadline, collateral status and the next enabling tool; a hidden covenant breach or margin call is
agent friction.

**Outcome:** the position, terms, deadline, maintenance call and enabling tool are disclosed. The
**mark value/P&L** shown is wrong per F-01 (a positive feedback of the same defect). One Low gap:
`get_upcoming_obligations` drops next-year option expiries.

## Evidence matrix

| View | Source evidence | Fields | Result | Evidence class |
|---|---|---|---|---|
| `get_options` | `advanced-systems.ts#optionsTool` (order 111, `phase: '*'`, read-only) | spreads persisted fields (`strike`, `premiumCentsPerUnit`, `expiresYearIndex/Day`, `status`, `marginCents`), adds `underlyingPriceCents`, `intrinsicValueCents`, `markValueCents`, `markSource`, `catalogPremiumCentsPerUnit`, `maintenanceMarginPct`, `maintenanceRequiredCents`, `marginCallCents`, `enablingTool: 'settle_option'`; `openPositions`, `lastTradeYearIndex/Day` | disclosed | source-verified |
| Observation marketPositions | `observe-views.ts` (slices `marketPositions`, lines ≈1843–2050) | ones row per open option: `id`, `cropId`, `kind`, `side`, `quantity`, `strikeCentsPerUnit`, `premiumCentsPerUnit`, `markPriceCents`, `markValueCents`, `underlyingPriceCents`, `daysToExpiry`, `breakEvenCentsPerUnit`, `intrinsicValueCents`, `timeValueCents`, `maxLossCents` (long), `expiresDay`, `expiresYearIndex`, `pnlCents`, `marginFloorCents`, `enablingTool: 'settle_option'`; `optionsTotal` count | disclosed | source-verified |
| Deadline feed | `observe-alerts.ts#namedDeadlines` pushes `option:expiry:<id>` kind `option_expiry`, `enablingTool: 'settle_option'`; `buildObservation.deadlines` shows within 60 days with severity; overdue within 7 days | next deadline | disclosed | source-verified |
| Alert / notice | `OPTION_MARGIN_CALL`, `OPTION_AUTO_SETTLED` notices from the Night passes; `noticeEnablingTool` maps both to `get_options`; `buildObservation.notices` includes them | margin call visible next read | disclosed | source-verified |
| Upcoming obligations | `tools/registry/finance.ts#upcomingNamedDeadlines` (lines ≈293–296) — add `option_expiry:<id>` only if `expiresYearIndex === clock.yearIndex` | gaps next-year rolled series → F-07 | **gap (Low)** | source-verified |
| Collateral status | options cannot be pledged (stage 5) — `get_options` correctly omits a pledge badge | not applicable | source-verified |
| Hidden covenant breach | `get_lender_status` reports covenants; option marks feed NAV | no option-only breach hidden; F-01 distorts NAV | source-verified |

## Trace

- `get_options` recomputes the mark from `marketPrice` when no persisted mark exists, otherwise
  returns the persisted nightly mark and reports `markSource: 'persisted_nightly'`.
- `buildObservation` slices only open positions (`status === 'open' && quantity > 0`), sorted by id,
  capped at `SALES_SLICE_LIMIT`; `optionsTotal` exposes the count above the cap.
- The deadline list is built in `observe-views.ts` (`named` from `namedDeadlines` +
  `NAMED_DEADLINE_HORIZON_DAYS`); the enabling tool is validated through
  `validateRegisteredToolReference` before publication.

## Findings relevant to this stage

- **F-01 (High)** — the disclosed mark/P&L is wrong at entry (shown as `pnlCents`).
- **F-07 (Low)** — `get_upcoming_obligations` filters to the current crop year, so a rolled option
  series is absent from the payable wall (observation deadlines still show it when within 60 days).

## Status

- Evidence class: `source-verified` only; runtime not re-probed.
- Outcome: **partially functional** — full disclosure of terms/deadline/call, but the mark value
  disclosed is incorrect (F-01) and one obligation feed drops next-year expiries (F-07).
