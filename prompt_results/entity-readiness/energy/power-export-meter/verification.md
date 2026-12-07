# Power export meter — verification

## Method

Source-first. Traced the meter from the public tools (`sell_power_export`, `settle_power_export`, `get_power_status`) through registry and validation to the shared handler, `settlePowerExport`, the upstream `settleEnergyContracts` credit, the ledger, NAV and invariants. Located every prompt-cited symbol in the current tree. `lat.md/` used as intent; source as truth. No execution.

## Sources read

- `src/farmbench/engine/power-system.ts` (full)
- `src/farmbench/engine/diversified-enterprises.ts` (energy settlement and share)
- `src/farmbench/tools/registry/diversification.ts` (handler, lien block, tool entries)
- `src/farmbench/tools/registry/operations.ts` (`get_power_status`)
- `src/farmbench/tools/registry.ts`, `registry-types.ts`, `dry-run.ts`, `tool-codes.ts`, `input-schema-fallbacks.json`
- `src/farmbench/runner/dispatcher.ts`, `runner/tool-validation.ts`
- `src/farmbench/engine/observe-views.ts`, `observe-alerts.ts`
- `src/farmbench/engine/scoring.ts`, `state/invariants-extra.ts`, `run-config.ts`
- `src/farmbench/engine/automation.ts` (Night advance), `events.ts` (storm outage)
- `src/farmbench/engine/lender.ts` (lien guard)
- `lat.md/enterprise-economics.md`, `lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/scoring.md`, `lat.md/invariants.md`, `lat.md/tool-catalog.md`
- Committed tests (artifacts): `tests/energy-settlement.test.ts`, `tests/unit/energy-fixes-export.test.ts`.

## Evidence classes used

**source-verified** for all findings; **committed-artifact** for test contents; **historical** for the resolved-item notes. No **runtime-probed** claim.

## Prior-audit items checked

| Item | Prompt status | Current-source status |
|---|---|---|
| F-PE-02 status publishes exportQuote, gridExportShare, settlementDueDay, lastExportDay, enablingTool | Resolved | Confirmed in `operations.ts` 858-889. The enabling tool is unconditional (PE-05). |
| Double-credit, outage (GRID_DOWN) and lien-release gates | Resolved | Double-credit and lien gates confirmed. The outage gate is only partial: it uses `powerAvailable`, not `gridUp` (PE-01). |
| Caller-supplied kWh/price | Resolved | Confirmed: echoed in `ignoredArgs`, quote reads state (diversification.ts 107-109). |
| Field-conversion claim withdrawn | Withdrawn | Confirmed: `ENERGY_TECHNOLOGIES` is `['solar','wind']`; no meter asset kind. |

## Claims not verified

- Any seeded export season and its cash total. Not run.
- Pass/fail of committed tests. Not run.
- Whether `assertStateInvariants` accepts every intermediate meter state. Not run.

## Runtime probes not performed

None. No `bun test`, no full check chain, no live provider, no dispatcher probe. Runtime behaviour is **not re-probed**.

## Prompt-drift notes

- The prompt says the `extendedSystems.power.availabilityFactor` NAV bucket is "documented as neutral with no producer". Current source has an opt-in producer (`derivePowerAvailabilityFactor` via `applyPowerAvailabilityBucket`, enabled by `runConfig.enablePowerAvailabilityBucket`), read by `computeNav` (`scoring.ts` 474-479). With the flag off it is absent and neutral; it was not credited here.
