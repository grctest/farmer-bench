# Biogas digester — verification

## Method

Source-first. Traced `build_digester`, `settle_biogas_revenue`, `apply_digestate` and `get_enterprise_status` from registry through handler, engine, ledger, inventory, NAV and invariants. Located every prompt-cited symbol in the current tree. `lat.md/` used as intent; source as truth. No execution.

## Sources read

- `src/farmbench/engine/diversified-enterprises.ts` (full)
- `src/farmbench/engine/power-system.ts` (power gate)
- `src/farmbench/tools/registry/diversification.ts` (full)
- `src/farmbench/tools/registry/operations.ts` (`get_power_status`)
- `src/farmbench/tools/registry.ts`, `registry-types.ts`, `tool-codes.ts`, `input-schema-fallbacks.json`
- `src/farmbench/runner/dispatcher.ts`, `runner/tool-validation.ts`
- `src/farmbench/engine/observe-views.ts`, `observe-alerts.ts`
- `src/farmbench/engine/scoring.ts` (structures, obligations, detailed NAV)
- `src/farmbench/engine/state/invariants-extra.ts` (`assertDiversifiedState`, `assertLeverageState`)
- `src/farmbench/engine/market-system.ts`, `tools/registry/market-channels.ts`, `tools/registry/markets-specialty.ts` (digestate sale gate callers)
- `lat.md/enterprise-economics.md`, `lat.md/scoring.md`, `lat.md/invariants.md`, `lat.md/tool-catalog.md`
- Committed tests (artifacts): `tests/energy-settlement.test.ts` (digestate cost basis), `tests/unit/engine/diversified-enterprises.test.ts`.

## Evidence classes used

**source-verified** for every finding; **committed-artifact** for test contents; **historical** for the resolved-item notes. No **runtime-probed** claim.

## Prior-audit items checked

| Item | Prompt status | Current-source status |
|---|---|---|
| Decommission-discharge seam (SO-01/WI-01) | Resolved | Confirmed for energy retire; no energy resale proceeds (see solar audit EN-SOL-09). |
| Observation mislabel F-BG-01/F-PE-01 | Resolved | Confirmed: `digesterAnnualRevenueCents` reads the installed record (`diversification.ts`:527-528, `observe-views.ts`:1273-1275). The *gate* at line 1268 still uses the constant (BG-04). |
| Caller-supplied kWh/price | Resolved | Confirmed for export: ignored args echoed, quote reads state. |
| Unregistered codes / missing status fields / once-per-year guard | Resolved | Confirmed: codes registered; status fields present; `ALREADY_SETTLED` guard at 1107-1109. |

## Claims not verified

- Seeded digester revenue, NAV trajectory, digestate application outcome. Not run.
- Pass/fail of committed tests. Not run.

## Runtime probes not performed

None. No `bun test`, no full check chain, no live provider, no dispatcher probe. Runtime behaviour is **not re-probed**.

## Prompt-drift notes

- The power-continuity NAV bucket has an opt-in producer in current source; the flag is off by default and it is not credited here.
