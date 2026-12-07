# Stage 1 - Meter truth

The export meter accrues only state-derived surplus kWh, with caller price and quantity arguments ignored at `sell_power_export`.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `sell_power_export` registered at `src/farmbench/tools/registry/diversification.ts:299-310`; alias `settle_power_export` at `:311-322`. |
| Reachable | pass | Same handler for both names: `settlePowerExportTool(state, args, false/true)` (`diversification.ts:308,320`). |
| Executed | pass | Quote is `powerExportQuoteCents(state)` (`diversification.ts:106`), not from args. |
| Effective | pass | Caller `priceCents`, `tariffCentsPerKwh`, `exportKwh` are collected into `ignoredArgs` and echoed, never used (`diversification.ts:107-109,123,131`). |
| Observable | pass | Response returns `exportKwh`, `tariffCentsPerKwh`, `creditCents`, `ignoredArgs` (`diversification.ts:114-118`). |
| Settled | pass | Settlement is `settlePowerExport(state, state.clock)` (`diversification.ts:126`); alias maps `NO_POWER_EXPORT` to `NOTHING_TO_SETTLE`. |
| Repeatable | pass | One-time settlement guard is in the shared engine (per the prompt note, re-verified as shared). |

## Full trace

- Public tool / schema: `sell_power_export` and `settle_power_export` (`diversification.ts:302-321`).
- Registration / availability: `diversificationToolEntries`, orders 132.4 and 132.5, domain `markets`, phase `M/A/E`.
- Handler: `settlePowerExportTool` (`diversification.ts:100`).
- Engine mutation: `settlePowerExport` in the power/market engine.
- Scheduler / Night caller: outage state advanced by `advancePowerNight` (`power-system.ts:342`).
- Persisted state / invariants: meter/surplus fields on the power state; export balance.
- Observation / alert: `ignoredArgs` and quote data; `observe-views.ts:1276` points at `settle_power_export`.
- Ledger / NAV: export credit posts through the settlement ledger.
- Source symbol: `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`, `#settlePowerExportTool`.
- Evidence class: source-verified.

## Notes

- Both names carry a marker in the response (`aliasOf` or `canonicalTool`/`aliasTool`) so the agent can tell which name it used while the engine path is identical (`diversification.ts:111-113`).
