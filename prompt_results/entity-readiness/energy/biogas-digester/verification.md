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

## Enhancement pass

Re-verification against the current tree, source-only.

- **Re-verified:** BG-01 (`digesterNavDeltaCents` 927-933 vs `computeNav` in `scoring.ts:777-783,584-590,1274-1304`), BG-02 (sole caller `diversification.ts:358`), BG-03 (`diversification.ts:372-376`), BG-04 (`observe-views.ts:1268`), BG-05 (`diversified-enterprises.ts:973,1110`), BG-06 (`:986` before `:997-1000`), plus the new retirement-payable finding (`diversification.ts:773-865`).
- **Could not be re-verified:** any runtime behaviour (cash, NAV, settlement, digestate application) - no run was executed. Fixed setup if authorised: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.
- **Queries used:** greps for `digesterNavDeltaCents|DIGESTER_CAPITAL_CENTS|DIGESTER_ANNUAL_REVENUE_CENTS|DIVERSIFIED_RESALE_SHARE|DIVERSIFIED_DECOMMISSION_SHARE`, `digesterNavDeltaCents|settleBiogasRevenue|buildDigester`, `decommission`, `retire|dispose|demolish`; reads of `diversified-enterprises.ts:920-1327`, `tools/registry/diversification.ts:320-878`, `scoring.ts:560-810,1240-1360`.
- **Evidence-class summary:** source-verified for every confirmed finding and the new one; committed-artifact for test contents; no runtime-probed claim. No severity changed; the new finding is Medium.

## Claims not verified

- Seeded digester revenue, NAV trajectory, digestate application outcome. Not run.
- Pass/fail of committed tests. Not run.

## Runtime probes not performed

None. No `bun test`, no full check chain, no live provider, no dispatcher probe. Runtime behaviour is **not re-probed**.

## Prompt-drift notes

- The power-continuity NAV bucket has an opt-in producer in current source; the flag is off by default and it is not credited here.
