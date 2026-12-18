# Gate 10 - Repeatable and economical

A second season must terminate without harness faults; guard paths must fail
safely and support cost must stay separate from economic viability.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Second-season loop: `advance_one_day`/`end_day` to day 730 (or a second run on carried state), `settle_energy_contracts`, `repair_structure`, `refuel`, `report_grid_outage`, `respond_to_incident`. [source-verified] |
| Registration/availability predicate | Year-scoped tools become available again (energy settlement due when `lastSettledYearIndex !== clock.yearIndex`); structure repair still needs a new construct order per cycle (`constructReady` reset). [source-verified] |
| Handler | As gates 7-9. [source-verified] |
| Engine mutation | All carry paths are year-index based, not array-length based: `fuelTankLeakOnceKey`, `energySettlementOnceKey`, `powerExportSettlementOnceKey`, `decommissionBookingOnceKey`. Structures, incidents and power state carry over. [source-verified] |
| Scheduler/Night caller | Same fixed Night order every day; `validateSystemOrder` pins the 16-system order. [source-verified] |
| Persisted state | Incidents are bounded at `MAX_INCIDENTS` (12) and are never pruned - contained incidents stay in the list. When the cap is hit `openIncident` returns `RECORD_CAP_EXCEEDED`, and the events caller `continue`s, so a second-season flood can no longer open its incident and `applyFloodAssetExposure` (which requires an open flood incident) stops charging flood damage. The path fails safely (no crash, no negative state) but silently weakens the consequence (F-12-12). [source-verified] |
| Observation/alert | Year-stamped notices; incidents remain visible in the observation with their status. [source-verified] |
| Recovery action | Respond/contain incidents; repair; retire enterprises; refuel. [source-verified] |
| Buyer/disposal gate | Carried condition lowers year-2 resale. [source-verified] |
| Ledger/NAV settlement | `scoreFarmRun` computes holding and forced-liquidation marks for any horizon; energy settlement is once per site-year. [source-verified] |
| Exact source symbol | `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`; `emergency-response.ts#MAX_INCIDENTS`/`#openIncident`; `clock.ts#advancePhase`. [source-verified] |
| Evidence class | source-verified |

**Verdict: PASS (technical repeatability), with a consequence-decay caveat.**

A second season has no reset or duplicate-key collision: every once key is
year-scoped and every carry shape is bounded. Support cost is separate from
viability: the generator, greenhouse and incident costs are paid in cash and
do not by themselves mint NAV. The caveat is F-12-12: the fixed incident cap
(12, never pruned) can suppress later incidents and therefore later flood
exposure, so consequences decay with run length rather than compounding.
