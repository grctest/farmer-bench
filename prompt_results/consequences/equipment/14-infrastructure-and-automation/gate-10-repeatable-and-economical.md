# Gate 10 - Repeatable and economical

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | The full Gate 1 surface replayed across a second season; `build_structure`/`sell_structure` is the repeatability probe. |
| Registration/availability predicate | Caps fail safely: `MAX_INFRASTRUCTURE_ASSETS` 100, `MAX_AUTOMATION_ASSETS` 20, `MAX_ENERGY_SITES` 20, sensor cap, `MAX_OUTAGE_DAYS` 30, `MAX_DRAINAGE_RUNOFF_STAMPS` 60, predation/security record caps. |
| Handler | All registry groups named in Gate 1. |
| Engine mutation | Year-1 state carries into year 2: condition, failed/overdue stamps, blockage, drift, outage debt, energy stamps. Annual maintenance and drainage maintenance charge again on day 1 of the next year by design. |
| Scheduler/Night caller | Same chain; no branch keys on `yearIndex === 0`. |
| Persisted state | `FarmState` extended seams; a 730-day run would apply the same once-keyed year stamps twice (year 0 and year 1). |
| Observation/alert | Alerts re-derive each year from the surviving stamps; `lastDueNoticeYearIndex`/`lastFailureNoticeYearIndex` compare to the current year so a new year re-notifies without resetting failure. |
| Recovery action | Same priced actions each year, with the same once-only guards. |
| Buyer/disposal gate | Same gates; no year-boundary bypass. |
| Ledger/NAV settlement | Once keys are year-scoped where they must repeat (`energy-settlement:<site>:<year>`), so a second season settles rather than being suppressed. |
| Exact source symbol | `scheduler/index.ts#createSchedulerSystem`; `automation.ts#runNightAutomations`; `diversified-enterprises.ts#energySettlementOnceKey`; `structures.ts#build_structure`. |
| Evidence class | source-verified |

## Repeatability

No infrastructure, automation, power, sensor or energy pass resets on year rollover, and none throws on an ordinary first-year state. Caps return structured refusals (`RECORD_CAP_EXCEEDED`, `LIMIT_REACHED`) rather than crashing. The one repeatability failure is state left by a sale: after `sell_structure` of a built hopper bin or flower cooler, the linked infrastructure asset remains, and a legitimate rebuild throws `RangeError` (duplicate asset) which `tools/tool-codes.ts#classifyToolError` classifies as `HARNESS_ERROR` because an unexpected `RangeError` escaping a handler is a programming fault (F-14-05).

## Economical

Support cost is separate from viability: repair, annual maintenance, residual automation labour and decommission are explicit postings, while revenue comes from separate enterprise paths. However the capital market is not arbitrage-free in this domain:

- `build_structure` then `sell_structure` returns more cash than the build cost (barn: 2,410,000 net proceeds for 2,000,000 cost; 1,000 bu hopper: ~761,000 for 475,000), repeatable each phase (F-14-04).
- A `generator` infrastructure registration at 100,000c installs the same 20 kW auto-transfer backup priced at 2,800,000c through `buy_automation` (F-14-06).

A riskless, repeatable positive margin is exactly what the benchmark's exploit policy forbids (`MARGIN_RULE_MAX_PROFIT_CENTS` = 0 in validity/exploits), so the economic half fails even though the season loop itself is expected to terminate.

## Verdict

**PARTIAL.** A second season terminates by construction and guard paths fail safely (source-verified), but the capital arbitrage and the post-sale harness fault violate the repeatable-and-economical proof (F-14-04, F-14-05, F-14-06). No 730-day run was executed.
