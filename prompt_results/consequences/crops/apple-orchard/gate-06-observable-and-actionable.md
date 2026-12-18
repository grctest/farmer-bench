# Gate 6 — Observable and actionable (apple)

**Verdict: Pass with caveats.** The overdue prune/thin, frost, disease and unharvested-harvest alerts are state-derived, carry block ids, windows, `nextOpenDay`, `nextOpenYearIndex`, severity steps and enabling tools, and are merged into the observation before loss. Caveats: `get_perennial_status` returns only an alert count, the block view omits yield history/training system/chill, and `nextWindowOpen` reports the window start even while a wrap window is open.

## Trace tuple

| Trace item | Evidence |
|---|---|
| Public tool/action and schema | `get_perennial_status`, `get_perennial_profiles`, `get_field_status`; all care tools carry `dry_run` in the field-work domain [source-verified]. |
| Registration / availability predicate | Phase `*` for the two perennial reads; `get_field_status` in the observe domain [source-verified]. |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts` lines 552–706; `src/farmbench/tools/registry/observability.ts` lines 570–590 [source-verified]. |
| Engine mutation | Read-only; `#perennialBlockAlerts` and `#perennialBlockView` are pure readers [source-verified]. |
| Scheduler / Night caller | Alerts are recomputed on every observation build (`observe-views.ts` line 5049 → `src/farmbench/engine/observe.ts#buildObservation`) [source-verified]. |
| Persisted state | None written by the reads; they disclose `perennialBlock` stamps and `yieldHistory`. |
| Observation / alert | See the alert table below. |
| Recovery action | Every alert names the enabling tool: `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `remove_perennial_block`. |
| Buyer / disposal gate | Not reached by the reads. |
| Ledger / NAV settlement | Payback alert is labelled `basis: 'advisory-projection'`, `settlementInput: false` (`observe-alerts.ts` lines 1133–1139); the field block view is labelled `advisory-projection` with `projectedFields` (`observe-alerts.ts` lines 3904–3938; `observe.ts` lines 4229–4232) [source-verified]. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` (1648–1785), `#perennialBlockView` (1524–1602); `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts` (1112–1143) [source-verified]. |
| Evidence class | source-verified. |

## Published alerts

| Id | Condition | expectedWindow | nextOpenDay | Severity | enablingTool |
|---|---|---|---|---|---|
| `perennial:prune:<fieldId>` | last prune season ≠ current season | 350–70 | 350 (wrap aware for year) | `high` when > 30 days late, else `medium` | `prune_perennial_block` |
| `perennial:thin:<fieldId>` | `lastThinYearIndex !== yearIndex` | 100–160 | 100 | `medium` when > 30 days late, else `low` | `thin_perennial_fruit` |
| `perennial:frost:<fieldId>` | `frostInjuryPct > 0` | 350–70 | 350 | `high` at ≥ 50%, else `medium` | `prune_perennial_block` |
| `perennial:disease:<fieldId>` | `diseasePressurePct > 0` | 1–365 | today | `high` at ≥ 50%, else `medium` | `remove_perennial_block` |
| `perennial:harvest:<fieldId>` | bearing age, no real harvest, day > 160 | 160–365 | 160 | `medium` | `harvest_perennial_block` |
| `perennial:<fieldId>:payback` | juvenile or realizable ≤ establishment | n/a | n/a | `medium` while juvenile, `low` at bearing | advisory only |

Arithmetic for the late step: `daysPastWindow(day, start, end)` (`perennial-blocks.ts` 1621–1627). For the wrap prune window, day 200 is `200 − 70 = 130` days late → `high`; day 80 is `80 − 70 = 10` → `medium`. For the plain thin window, day 200 is 40 late → `medium`. The prune window for apple is 350–70 and the thin window 100–160 (profile lines 117–120) [source-verified].

## What the reads disclose

- `get_perennial_profiles` publishes label, bearing age, both care windows, establishment cost, yield/price, `realizableValueCentsPerAcre`, `noMonetizationPath` (true for apple), `inHorizonSaleOutlet` (null), `yearsToBearing`, training systems, owner-hour gate disclosure and the strawberry provisional tag (`tools/registry/perennial-blocks.ts` lines 552–608) [source-verified].
- `get_perennial_status` returns each block spread with `yearsToBearing`, training factors, `salvageValueCents`, `realizableValueCents`, `establishmentCostCents`, `costVsRealizableValue`, `realizableValueMinusEstablishmentCostCents`, `paybackBeyondHorizon` and a warning, plus `alerts` (a **count**) and `horizonWarning` (lines 609–706) [source-verified].
- `perennialBlockView` publishes `cropId`, `ageYears`, `yearsToBearing`, `cropLoadPct`, `targetCropLoadPct`, `standHealthPct`, `diseasePressurePct`, `lastPruneYearIndex`, `lastThinYearIndex`, `nextTool`, `nextHarvestYearIndex`, `horizonYears`, `bearsWithinHorizon` (1524–1602). It does **not** publish `yieldHistory`, `trainingSystem` or `chillHours` [source-verified].

## Caveats

1. `get_perennial_status` gives `alerts: perennialBlockAlerts(state).length`, not the alert rows; an agent that never reads the full observation cannot see which alert fired (`tools/registry/perennial-blocks.ts` line 698) [source-verified].
2. `nextWindowOpen` always returns `nextOpenDay: startDay` (`perennial-blocks.ts` 1634–1645). While the wrap prune window is open (e.g. day 10), the alert says the next open day is 350, which is wrong; `careWindowData` in the tool registry uses `nextOpenDay: open ? null : startDay` instead (lines 125–133), so the two surfaces disagree [source-verified].
3. The thin alert and `nextTool` do not check whether the thin window is open: a juvenile block on day 1 is told to thin even though the tool will reject until day 100 (`perennialBlockView` lines 1591–1595; `perennialBlockAlerts` lines 1702–1717) [source-verified].
4. Chill hours (900) are never disclosed by any read except the source profile; `get_perennial_profiles` does not include `chillHours` [source-verified].
