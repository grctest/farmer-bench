# Findings and fixes

Re-derived from current source on **2026-12-29** for `prompts/plan-prompt/energy-04-power-export-meter.md`. Evidence class: `source-verified` throughout; no runtime probe was performed.

## Summary

| ID | Severity | Title | Status |
|---|---|---|---|
| F-PE-03 | Medium | Export receivable is zeroed in NAV while the grid is down | implemented and verified |
| F-PE-04 | Medium | Grid-down site settlement silently discards the export share | implemented and verified |
| F-PE-05 | Medium | No export-meter alert/deadline; balance missing from `get_enterprise_status` | implemented and verified |
| F-PE-01 | — | (prior) `get_power_status` observation of the meter | **verified resolved** |
| F-PE-02 | — | (prior) double-credit / GRID_DOWN / lien gates | **verified resolved** |
| F-PE-06 | Low | Duplicate settlement reports `NO_POWER_EXPORT`, not `ALREADY_SETTLED` | implemented and verified |
| F-PE-07 | Low | `priceCents` absent from the exported provider schema | implemented and verified |
| F-PE-08 | Low | Public tool maps engine `GRID_DOWN` → `PRECONDITION_FAILED`; docs say `GRID_DOWN` | implemented and verified |
| F-PE-09 | Low | Meter credit / export settlement rebuilds `PowerState` and drops `lastOutage` | implemented and verified |
| F-PE-10 | Low | `sell_power_export` / `settle_power_export` exposed with no balance predicate | implemented and verified |
| F-PE-11 | Low | `NOT_DUE` names `settle_energy_contracts` as its own enabling tool | implemented and verified |

No Critical or High findings. No source was modified during this audit.

---

## F-PE-03 — Export receivable is zeroed in NAV while the grid is down (Medium)

**Where:** `src/farmbench/engine/power-system.ts#powerExportQuoteCents` (`:700-726`) and `src/farmbench/engine/scoring.ts#computeNav` (`:908-910`).

**What:** `powerExportQuoteCents` returns `creditCents: 0` whenever `state.extendedSystems.power.gridUp === false` (`power-system.ts:727-728`). `computeNav` uses `powerExportQuoteCents(state).creditCents` as `exportReceivableCents` and adds it to `receivables` (`scoring.ts:908-910`). The meter is intact and will be payable when the grid returns, so an outage silently removes a real receivable from both NAV bases. This contradicts the comments in `scoring.ts:906-909` ("the tariff value is owed whenever the grid or the year-end pass has not yet cashed it") and `systems.ts:185-186` ("A grid outage leaves the meter intact, where NAV now carries it").

**Fix:** add a state-only receivable authority, e.g. `powerExportReceivableCents(state) = round(max(0, round(exportMeterKwh)) × catalogPowerPrices().exportCentsPerKwh)` in `power-system.ts`, and use it in `computeNav` instead of the grid-gated quote. Keep `settlePowerExport`'s `GRID_DOWN` refusal unchanged.

**Regression scenarios:**
- Positive: a state with `exportMeterKwh = 1_000`, `gridUp = false` → `computeNav(...).receivables` includes 8,000 cents; `settlePowerExport` still refuses with `GRID_DOWN` and posts nothing.
- Negative: with `exportMeterKwh = 0` the receivable is 0 in both bases; forced NAV equals holding NAV for that bucket.

## F-PE-04 — Grid-down site settlement silently discards the export share (Medium)

**Where:** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (`:1268`, `:1273-1280`) and `src/farmbench/engine/power-system.ts#creditPowerExportMeter` (`:623-661`).

**What:** `creditPowerExportMeter` returns the input state unchanged when `power.gridUp === false` (`power-system.ts:627-629`). `settleEnergyContracts` still stamps `lastSettledYearIndex` on the site and still reports the full `exportKwh` in its response `data`. So when the year-end Night pass (or an agent) settles during an outage, the export kWh are dropped with no notice, no meter change, and no way to recover them — a silent revenue loss and misleading tool output.

**Fix:** pick one authoritative rule and enforce it at both layers:
1. If the meter is state (preferred): credit `exportMeterKwh` regardless of `gridUp` and let `settlePowerExport` refuse with `GRID_DOWN` until the grid returns; or
2. If no export is allowed during an outage: have `settleEnergyContracts` fail closed with `GRID_DOWN` before stamping `lastSettledYearIndex`, returning `enablingTool: 'get_power_status'`, and stop reporting an `exportKwh` credit that did not happen.

**Regression scenarios:**
- Positive: `gridUp = false`, one due site → either `settleEnergyContracts` returns `GRID_DOWN` and leaves `lastSettledYearIndex` unchanged (option 2), or the meter grows by `exportKwh` and the response matches state (option 1).
- Negative: `gridUp = true` behaves exactly as today; no cash is posted and no meter change occurs while down.

## F-PE-05 — No export-meter alert/deadline and no balance in `get_enterprise_status` (Medium)

**Where:** `src/farmbench/engine/observe-alerts.ts` (no export reference), `src/farmbench/tools/registry/diversification.ts#get_enterprise_status` (`:460-610`), `src/farmbench/engine/observe.ts#buildObservation`.

**What:** There is no alert for a positive `exportMeterKwh` and no per-meter settlement deadline; `get_enterprise_status` publishes site data and `settlementDueDay: 365` but not `exportMeterKwh` or `powerExportQuoteCents`. The balance is only visible through `get_power_status` and the `sell_power_export` profit lever (`profit-opportunities.ts:355`), which is capped (`MAX_OBSERVED_OPPORTUNITIES = 8`) and can be crowded out. This is a hidden-balance agent-friction gap.

**Fix:** add an alert in `observe-alerts.ts` (e.g. `power:export_meter`, kind `finance`, severity medium, `message` carrying kWh and the 8¢/kWh quote, `enablingTool: 'sell_power_export'`, and `deadlineDay` derived from the year-end day 365), and add `exportMeterKwh`, `exportTariffCentsPerKwh`, `exportCreditCents` and `exportGridDown` to `get_enterprise_status`.

**Regression scenarios:**
- Positive: state with `exportMeterKwh = 64_000` produces an alert naming `sell_power_export` and the quote; `get_enterprise_status` contains `exportMeterKwh: 64_000`.
- Negative: `exportMeterKwh = 0` produces no export alert and `get_enterprise_status` shows 0 / null without error.

## F-PE-06 — Duplicate settlement reports `NO_POWER_EXPORT`, not `ALREADY_SETTLED` (Low)

**Where:** `src/farmbench/engine/power-system.ts#settlePowerExport` (`:784-812`).

**What:** the `ALREADY_SETTLED` guard requires `quote.exportableKwh > 0` (`:785`). A successful settlement zeroes `exportMeterKwh`, so an immediate second call falls through to `NO_POWER_EXPORT`. Nobody is paid twice (the ledger once-key is the real guard), but the code is less specific than the contract.

**Fix:** test the once key / `lastExportSequence === creditSequence && lastExportYearIndex === yearIndex` before the balance check, or document the current behaviour.

**Regression scenarios:**
- Positive: two sequential `settlePowerExport` calls at the same credit sequence → first OK, second `ALREADY_SETTLED`, ledger has exactly one `power-export-settlement:` posting.
- Negative: after a new meter credit increments `exportCreditSequence`, settlement succeeds once more.

## F-PE-07 — `priceCents` absent from the exported provider schema (Low)

**Where:** `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` / `REJECTED_PRICE_ARG_KEYS`, generated schema for `sell_power_export` / `settle_power_export`.

**What:** the handler echoes `priceCents` in `ignoredArgs` (`diversification.ts:133-137`), and the JSON fallback table names it, but `fallbackArgKeysFor` filters it out because it is in `REJECTED_PRICE_ARG_KEYS` and `sell_power_export` is not in `PRICE_ARGS_USED_BY_TOOL`. The exported provider schema therefore exposes `action`, `exportKwh`, `tariffCentsPerKwh` (plus generic market args) but not `priceCents`; permissive validation still accepts the key.

**Fix:** add `priceCents` to the allowed-price set for these two tools (e.g. a dedicated `IGNORED_EXPORT_ARG_KEYS` allowance) or remove `priceCents` from the `ignoredArgs` list and document the accepted trade args.

**Regression scenarios:**
- Positive: `exportToolSchemas()` for `sell_power_export` includes `priceCents`; a call with `priceCents` still settles at the 8¢ tariff and echoes it in `ignoredArgs`.
- Negative: `exportKwh` and `tariffCentsPerKwh` continue to be accepted and ignored.

## F-PE-08 — Public tool rewrites `GRID_DOWN` to `PRECONDITION_FAILED` (Low)

**Where:** `src/farmbench/tools/registry/diversification.ts#settlePowerExportTool` (`:158-164`) vs `lat.md/machinery-labor.md` ("refuses settlement with `GRID_DOWN`") and `power-system.ts:770-779`.

**What:** the engine returns `GRID_DOWN`; the tool maps it to `PRECONDITION_FAILED` with `reason: 'grid_down'`. Both codes are registered, but the public surface contradicts the documentation.

**Fix:** publish `GRID_DOWN` from the tool (it is already in `tool-codes.ts`) and keep `reason: 'grid_down'`; or update the docs to say the public tool reports `PRECONDITION_FAILED` with reason `grid_down`.

**Regression scenarios:**
- Positive: grid-down `sell_power_export` returns a code that matches the documentation, with `enablingTool: 'get_power_status'`.
- Negative: no ledger posting and the meter is unchanged.

## F-PE-09 — Meter credit rebuilds `PowerState` and drops `lastOutage` (Low)

**Where:** `src/farmbench/engine/power-system.ts#creditPowerExportMeter` (`:633-659`) and `#settlePowerExport` (`:816-834`).

**What:** both functions build a fresh `power` object from selected fields; `lastOutage` (the restored-outage receipt), and the `outageNights` / `outageFuelUsedL` / `outageFuelCostCents` counters are not carried. A settlement therefore wipes the last-outage receipt even though the meter is unrelated to outage history.

**Fix:** spread `...power` first in the rebuilt object and override only the export fields.

**Regression scenarios:**
- Positive: an outage ending (which sets `lastOutage`) followed by a meter credit keeps `lastOutage` intact.
- Negative: the meter credit still increments `exportCreditSequence` and adds `exportMeterKwh` once.

## F-PE-10 — Export tools have no balance predicate (Low)

**Where:** `src/farmbench/tools/registry/diversification.ts` `sell_power_export` (`:337-348`) and `settle_power_export` (`:349-360`).

**What:** neither entry sets `available`, so `availableToolsForState` lists them in every morning/afternoon/evening on every farm, including farms with no energy site or no meter. The handler returns a correct `NO_POWER_EXPORT` refusal; the friction is needless surface area.

**Fix (optional):** add `available: (state) => (state.extendedSystems?.power?.exportMeterKwh ?? 0) > 0`; keep the handler refusal for direct calls.

**Regression scenarios:**
- Positive: `availableToolsForState` hides the two tools when `exportMeterKwh = 0` and shows them when `> 0` in `M/A/E`.
- Negative: a direct call with no meter still returns `NO_POWER_EXPORT`.

## F-PE-11 — `NOT_DUE` names itself as the enabling tool (Low)

**Where:** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (`:1085-1097`).

**What:** when `clock.day < 365`, `NOT_DUE` returns `enablingTool: 'settle_energy_contracts'` — the same tool just called. It should point at the clock advance (`end_phase` / `advance_one_day`) or simply state the due day.

**Fix:** set `enablingTool: 'end_phase'` (or omit it and keep `settlementDueDay`).

**Regression scenarios:**
- Positive: a day-100 call returns `NOT_DUE` with `settlementDueDay: 365` and an enabling tool that is not itself.
- Negative: a day-365 call settles as before.


---

## Implementation status (2026-12-29)

All eleven findings are implemented and verified. No finding is blocked.

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F-PE-03 | Medium | Implemented and verified | `src/farmbench/engine/power-system.ts` new `powerExportReceivableCents`; `src/farmbench/engine/scoring.ts` `computeNav` (`exportReceivableCents`) and `deferredSaleExposureCents`; `lat.md/scoring.md` receivable paragraph | `tests/unit/energy-fixes-export.test.ts` → "F-PE-03/F-PE-04 an outage keeps the export receivable in NAV and the meter intact" (8,000 c receivable while `gridUp:false`; `settlePowerExport` still `GRID_DOWN`) |
| F-PE-04 | Medium | Implemented and verified | `src/farmbench/engine/power-system.ts` `creditPowerExportMeter` (meters storage even while the grid is down); `settlePowerExport` keeps the `GRID_DOWN` refusal | `tests/unit/metered-export-v6.test.ts` MEX-05 "settling on day 365 during an outage keeps kWh for later payout"; "F-PE-03/F-PE-04 … meter intact" |
| F-PE-05 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` `domainObservationAlerts` adds the `power:export_meter` alert (kind `finance`, severity medium, `deadlineDay` 365, `enablingTool: 'sell_power_export'`, data kWh/tariff/credit/gridDown); `src/farmbench/tools/registry/diversification.ts` `get_enterprise_status` adds the `powerExport` block (`exportMeterKwh`, `exportTariffCentsPerKwh`, `exportCreditCents`, `exportGridDown`, `settlementDueDay`, `enablingTool`) | `tests/unit/energy-fixes-export.test.ts` → "F-PE-05 a metered balance raises an export alert and status publishes the meter" (alert present with 1,000 kWh / deadline 365; absent with no meter; status publishes the four fields) |
| F-PE-06 | Low | Implemented and verified | `src/farmbench/engine/power-system.ts` `settlePowerExport` now tests the `(year, creditSequence)` once key and `lastExportSequence` **before** the balance check | `tests/unit/energy-fixes-export.test.ts` → "F-PE-06 a replayed settlement reads ALREADY_SETTLED and a new credit pays once more" (one ledger once-key posting; a fresh credit settles again at 4,000 c) |
| F-PE-07 | Low | Implemented and verified | `src/farmbench/tools/registry/diversification.ts` `sell_power_export` / `settle_power_export` hand-written `inputSchema` advertise `priceCents`, `tariffCentsPerKwh`, `exportKwh` (schema now inherited by `exportToolSchemas()`) | `tests/unit/energy-fixes-export.test.ts` → "F-PE-07 the provider schema advertises priceCents and settlement still uses the tariff" (both schemas expose the three keys; a `priceCents: 99` call echoes `ignoredArgs: ['priceCents']` and still pays 8,000 c) |
| F-PE-08 | Low | Implemented and verified | `src/farmbench/tools/registry/diversification.ts` `settlePowerExportTool` no longer remaps `GRID_DOWN` to `PRECONDITION_FAILED` (the alias still maps `NO_POWER_EXPORT` → `NOTHING_TO_SETTLE`) | `tests/unit/energy-fixes-export.test.ts` "F-03 settlement with the grid down is refused…" (`tool.code === 'GRID_DOWN'`); `tests/unit/metered-export-v6.test.ts` MEX-05 |
| F-PE-09 | Low | Implemented and verified | `src/farmbench/engine/power-system.ts` `creditPowerExportMeter` and `settlePowerExport` rebuild `PowerState` with `...power`, so `lastOutage` and the outage counters survive | `tests/unit/metered-export-v6.test.ts` (10 tests) and `tests/unit/energy-fixes-export.test.ts` (13 tests) pass with the spread rebuild |
| F-PE-10 | Low | Implemented and verified | `src/farmbench/tools/registry/diversification.ts` new `exportMeterSurfaceAvailable`, wired as `available` on both `sell_power_export` and `settle_power_export` | `tests/unit/energy-fixes-export.test.ts` → "F-PE-10 the settlement tools are exposed only where a meter can exist" (hidden on the canonical opening; visible with a power seam); `tests/unit/tools/tool-name-surface.test.ts` still 16/16 |
| F-PE-11 | Low | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts` `settleEnergyContracts` `NOT_DUE` now returns `enablingTool: 'end_phase'` | `tests/unit/energy-fixes-export.test.ts` → "F-PE-11 NOT_DUE names the clock advance, not itself" |
| F-PE-01 / F-PE-02 | — | Re-verified resolved | — | `get_power_status.exportQuote`, the double-credit once key and the lien gates remain covered by `tests/unit/metered-export-v6.test.ts` (MEX-03, MEX-10, MEX-11) |

### Intentional behaviour changes

- **F-PE-06**: a second `sell_power_export` / `settle_power_export` after a successful settlement now reads `ALREADY_SETTLED` (was `NO_POWER_EXPORT` / `NOTHING_TO_SETTLE`). No cash moves in either case; the once key is still the real guard.
- **F-PE-08**: the public tool now publishes the engine code `GRID_DOWN` instead of `PRECONDITION_FAILED` with `reason: 'grid_down'`. `lat.md/machinery-labor.md` already documented `GRID_DOWN`.
- **F-PE-10**: on a farm with neither a power seam nor an energy site, the two settlement tools are no longer listed in `availableToolsForState`; a direct call there is rejected by the dispatcher availability gate (`PHASE_NOT_ALLOWED`) before the handler. Once a meter has existed (the seam persists after settlement) both the `NO_POWER_EXPORT` and `ALREADY_SETTLED` refusals remain reachable.
- **F-PE-03**: the grid-gated `powerExportQuoteCents.creditCents` is unchanged (0 while `gridDown`); NAV and the deferred-sale exposure now read the state-only `powerExportReceivableCents`.

### Stale tests corrected to the new contract

- `tests/unit/energy-fixes-export.test.ts` F-02: asserted the grid-gated quote credit of 8,000 c during an outage; now asserts `quote.gridDown`/`quote.creditCents === 0` and `powerExportReceivableCents === 8,000`.
- `tests/unit/energy-fixes-export.test.ts` F-03 and F-03/F-08: `PRECONDITION_FAILED` → `GRID_DOWN`, `NO_POWER_EXPORT`/`NOTHING_TO_SETTLE` on the duplicate → `ALREADY_SETTLED`.
- `tests/unit/metered-export-v6.test.ts` MEX-05: `PRECONDITION_FAILED` → `GRID_DOWN`.
