# Stage 10 — Alerts and observation

**Result: partially functional** (PS-01 High, PS-05 Low). Evidence: **source-verified** (no runtime probe). Persona: seed `1`, ruleset `realism_v1`, canonical opening, 365-day horizon (declared only).

## Complete trace

- **Alerts.** `perennialBlockAlerts` (`engine/perennial-blocks.ts:1648–1784`) iterates fields with blocks and emits:
  - `perennial:prune:<fieldId>` — `expectedWindow {340,60}`, severity `late > 30 ? 'high' : 'medium'`, `nextOpenDay`/`nextOpenYearIndex`, `enablingTool: 'prune_perennial_block'` (1678–1701).
  - `perennial:thin:<fieldId>` — `expectedWindow {90,150}`, severity `late > 30 ? 'medium' : 'low'`, `enablingTool: 'thin_perennial_fruit'` (1702–1717).
  - plus `perennial:frost:*`, `perennial:disease:*` and `perennial:harvest:*` alerts with paid-prune/removal/harvest enabling tools (1718–1782).
  - `daysPastWindow` (1621–1627) and `nextWindowOpen` (1634–1645) handle wrap-around windows; `late` counts days past the 340–60 / 90–150 windows.
- **Wiring.** `observe-views.ts:5049` spreads `perennialBlockAlerts(state)` into the observation alert fan-in; `buildObservation` (`observe.ts`) applies notice/alert caps and enabling-tool normalization (`noticeEnablingTool`/`resolveEnablingTool`), and encloses the result in `Observation`. `installRegisteredToolNames(providerVisibleTools())` (`registry.ts:973`) makes every emitted enabling tool validate against live provider names.
- **Block view.** `perennialBlockView` (`perennial-blocks.ts:1524–1602`) publishes `cropId`, `ageYears`, `yearsToBearing`, `cropLoadPct`, `targetCropLoadPct`, `standHealthPct`, `diseasePressurePct`, `lastPruneYearIndex`, `lastThinYearIndex`, `nextTool`, `nextHarvestYearIndex`, `horizonYears`, `bearsWithinHorizon`. `nextTool` chooses `prune_perennial_block` → `thin_perennial_fruit` → `harvest_perennial_block` → `end_day` in that priority (1582–1595). `tools/registry/observability.ts:578–581` attaches it to `get_field_status`; `observe.ts:4229–4232` labels the projection-only block fields `advisory-projection`.
- **Status tools.** `get_perennial_status` (tools/registry/perennial-blocks.ts:610–705) reports age, training factors, `salvageValueCents`, `realizableValueCents`, `establishmentCostCents`, `costVsRealizableValue`, `paybackBeyondHorizon`, warning, and `alerts: perennialBlockAlerts(state).length` (698). `get_perennial_profiles` (553–608) adds provisional disclosure and owner-hour gate (566, 593–595).
- **Payback alert.** `observe-alerts.ts#perennialPaybackAlerts` (1112–1143) publishes `perennial:<fieldId>:payback` with `basis: 'advisory-projection'`, `settlementInput: false`, and suppresses the alert when `yearsToBearing <= 0 && realizableCents > establishmentCents` (1132). For strawberry this condition is true with the gross value, so **no payback alert is shown** even though settlement applies a 50% provisional haircut.
- **Invariants / persistence.** Block seam validated by `assertStateInvariants` (`invariants-extra.ts:530–547`); alerts are derived from persisted state each observation, so they survive ticks and the year boundary.

## Evidence matrix

| Gate | Verdict | Source evidence |
|---|---|---|
| Exposed | ✓ | `get_perennial_status`/`get_perennial_profiles` are phase `'*'` reads; alerts are observation-only. |
| Reachable | ✓ | No prerequisite; available from the opening state and on any block field. |
| Executed | ✓ | `perennialBlockAlerts` and `perennialBlockView` are live callers from `observe-views`/`get_field_status`. |
| Effective | ✓ | Prune/thin/harvest alerts disclose windows, lateness, next tool; `nextTool` sequences care. |
| Observable / recoverable | △ | Care alerts correct (✓), but the one economic alert is suppressed and the status realizable value is gross (PS-01). |
| Settled / durable | ✓ | Observation only; no settlement mutation; state seams persist and validate. |
| Repeatable / economical | △ | Alerts repeat each tick from state; economic signal overstated (PS-01). |

## Finding (PS-01, High)

`get_perennial_status` computes `realizableValueCents = field.acres × profile.yieldLbPerAcreAtBearing × profile.priceCentsPerLb` (tools registry 642–649) and feeds `paybackBeyondHorizon` from it, without the provisional 50% haircut, `perennialBlockFactor`/training yield, or grade factor that `harvestBlock` applies. On 40 ac that is 61,600,000¢ versus ≈27,720,000¢ settled (US No. 1) — ~2.2× overstatement — and the status row carries no `provisional` marker. `perennialPaybackAlerts` uses the same gross product and suppresses the strawberry alert entirely. Fix and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md#ps-01-high).

PS-05 (Low): `chillHours: 400` is neither enforced nor disclosed here (see stage 1).
