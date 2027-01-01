# Power export meter — agentic readiness audit

Audit of `prompts/plan-prompt/energy-04-power-export-meter.md` against the current source tree on **2026-12-29**. The entity is one **power export meter**: `POWER_EXPORT_CENTS_PER_KWH = 8`, `POWER_BUY_CENTS_PER_KWH = 8`, `ENERGY_GRID_EXPORT_SHARE = 0.5`.

## Verdict

**Implemented and verified**

All nine audit findings (3 Medium, 6 Low) are fixed in source and covered by regression tests; the two prior findings (F-PE-01, F-PE-02) remain resolved. The export meter is a single-authority, state-backed loop: `settleEnergyContracts` meters solar/wind generation once per site-year (also while the grid is down) and credits the 50% export share to `extendedSystems.power.exportMeterKwh`; `powerExportQuoteCents` prices the state meter at the published 8¢/kWh tariff; `powerExportReceivableCents` carries the meter in NAV even while a grid outage strands the cash; `settlePowerExport` posts cash once behind a `(year, creditSequence)` ledger once-key and reports `ALREADY_SETTLED` on a replay; `sell_power_export` / `settle_power_export` are the two public settlements, surfaced only where a meter can exist and publishing the engine's `GRID_DOWN` refusal; a positive meter raises a `power:export_meter` finance alert with the year-end deadline and reaches `get_enterprise_status.powerExport`; and the year-end Night pass auto-settles both the contract and the meter.

- **Technical support**: 9/9 loop stages are traceable end to end in source, and the settlement loop is covered by committed regression tests (`tests/unit/energy-fixes-export.test.ts`, `tests/unit/metered-export-v6.test.ts`). 0 Critical, 0 High, 0 Medium, 0 Low open findings.
- **Economic result**: source-derived arithmetic only (not a run). The export quote is derived from metered kWh, never fixed or caller-supplied; the contracted floor binds the non-export share only, so a below-floor season still pays export on metered kWh. No seed-level profitability claim is made.

The original audit (2026-12-29) read "Partially functional" with F-PE-03..F-PE-11 open; see `findings-and-fixes.md` ("Implementation status") for the resolution of each finding and the tests that verify it.

## Persona / evidence configuration

| Field | Value |
|---|---|
| Seed | `farmbench-pe-audit-2026-12-29` (recorded; no run executed) |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` (canonical opening, `CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks, yearIndex 0 → 1 |
| Evidence classes | `source-verified` for every anchor and trace below; `committed-artifact` where a committed lane/test is cited; no `runtime-probed` claim |

## Report contents

- [verification.md](verification.md) — anchor table, symbol/file presence, schema introspection, method
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes and regression scenarios
- [01-identity-and-metering-authority.md](01-identity-and-metering-authority.md)
- [02-meter-crediting-from-upstream-site.md](02-meter-crediting-from-upstream-site.md)
- [03-quote-and-price-authority.md](03-quote-and-price-authority.md)
- [04-settlement-and-once-only-posting.md](04-settlement-and-once-only-posting.md)
- [05-enabling-tools-and-phase-gates.md](05-enabling-tools-and-phase-gates.md)
- [06-outage-and-grid-interaction.md](06-outage-and-grid-interaction.md)
- [07-observation-and-alerts.md](07-observation-and-alerts.md)
- [08-failure-modes-and-recovery.md](08-failure-modes-and-recovery.md)
- [09-profit-invariants-and-repeatability.md](09-profit-invariants-and-repeatability.md)

## Method

1. Read the non-test `lat.md/` design docs, `README.md` and `CHANGELOG.md` first, then re-derived reality from source.
2. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
3. Searched callers of every named helper (`creditPowerExportMeter`, `powerExportQuoteCents`, `settlePowerExport`, `reportGridOutage`, `powerAvailable`, `advancePowerNight`, `stormOutageDays`, `settleEnergyContracts`, `lienSaleGuard`).
4. Inspected the generated provider schemas and boundary validation by importing the registry module in a read-only script (`/tmp/inspect_pe.ts`, no state mutation, no dispatcher call, not a probe of behaviour). Behaviour was **not** runtime-probed.

## Non-findings confirmed in current source

- `ENERGY_TECHNOLOGIES` is exactly `['solar', 'wind']`; there is no `power export` field-conversion site and no purchasable meter asset/tool.
- `F-PE-02` is resolved: `get_power_status` publishes `exportQuote`, `gridExportShare`, `settlementDueDay`, `lastExportDay` and `enablingTool: 'settle_power_export'`.
- The double-credit, `GRID_DOWN` settlement refusal and `SALE_REQUIRES_LIEN_RELEASE` gates are present.
- Caller-supplied kWh/price args are ignored and echoed in `ignoredArgs`; `powerExportQuoteCents` reads the state meter.
- The export receivable **is** priced into NAV now (`scoring.ts` `exportReceivableCents` → `receivables`), so the prior caveat "the export receivable is not priced into NAV" no longer matches current source. The residual issue is that the receivable is zeroed while `gridUp === false` (F-PE-03).

