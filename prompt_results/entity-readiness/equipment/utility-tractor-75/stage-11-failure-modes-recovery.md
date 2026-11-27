# Stage 11 — Failure modes and recovery

**Stage verdict:** Partially functional. Every enumerated failure returns a specific, non-destructive rejection code and the engine provides the named recovery tools. The gap is observability: several machine notices are classified as passive in `Observation` and carry no `enablingTool`. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Failure | Rejection code / source | Enabling tool in result / notice | Observation enabling tool | Result |
|---|---|---|---|---|
| Breakdown | `MACHINE_OUT_OF_SERVICE` / `MACHINE_BREAKDOWN` notice — `engine/machinery-system.ts:219-248,262-275`; `engine/observe-alerts.ts:1499` | `repair_machine` in result/notice map | Yes (`NOTICE_TOOL_BY_CODE`) | Pass |
| Empty tank mid-job | `dry` set → `pauseWorkOrder(..., 'machine refuel — tank dry')` `engine/machinery-system.ts:276-288`; `FUEL_RESERVE_LOW` `:923-952` | message "refuel before further field work" | **No** — `FUEL_RESERVE_LOW` absent from `NOTICE_TOOL_BY_CODE` (`UT75-008`) | Partial |
| Grounded field | `MACHINE_OUT_OF_SERVICE` (`reason: grounded_until_serviced`) `tools/registry-work-order-activation.ts:116-128`; `machine-capability.ts:81-92` | `repair_machine` implied by reason but not named | via `MACHINE_BREAKDOWN` only | Partial |
| Cold-start refusal | `coldStartRiskPct` and `FUEL_GELLING_RISK` (`machinery-system.ts:867-917`); `coldStartFailureRisk` `engine/machinery.ts:997-1004` | "winter grade protects cold starts" | **No**, and status inverted (`UT75-002`) | Fail |
| Overdue calibration | `SPRAYER_UNCALIBRATED`/`PLANTER_UNCALIBRATED`/`TYRES_UNCALIBRATED` `machinery-system.ts:679-713` | message only | **No** (`UT75-008`) | Partial |
| Missing parts | `PARTS_UNAVAILABLE` `tools/registry/machinery-repair.ts:123-139` | "yard repair needs a stocked spare-parts lot" | N/A (synchronous rejection) | Pass |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` `tools/registry/machinery.ts:526-540`; `machinery-auction.ts:158-173,348-363` | `enablingTool: 'release_lien'` in result | **No** as notice (`UT75-008`) | Partial |
| Rejected configure | `IMPLEMENT_INCOMPATIBLE` `tools/registry/machinery-configure.ts:76-86,93-137,154-160` | reason string | N/A (synchronous rejection) | Pass |
| Fuel-order/lay-up notifications | `FUEL_DELIVERED`, `MACHINE_LAID_UP`, `REPAIR_COMPLETED`, `MACHINE_DELIVERED` | reason text | **No** | Partial |

## Full end-to-end trace

- **Public tool / exact schema:** recovery tools are `refuel` (stage 5), `repair_machine` (stage 7), `calibrate_equipment` (stage 4), `lay_up_machine` (stage 8), `release_lien` (finance tool), `relist_machine_auction` (stage 10), `activate_work_order` (stage 2). All have generated closed schemas (except `lay_up_machine` hand-written — `UT75-011`) and M/A/E phases.
- **Registration / availability:** each recovery tool registered once; `repair_machine`/`refuel`/`calibrate_equipment`/`lay_up_machine` flow through `machineryToolEntries`; `release_lien` from `finance` group. `noticeEnablingTool` validates every mapped tool against provider-visible names (`engine/enabling-tool-integrity.ts#validateRegisteredToolReference`, used at `observe-alerts.ts:1550-1556`).
- **Handler:** each failure returns `{state: unchanged, code, data}` before any mutation — verified in the handlers cited above; result codes normalized through `tool-codes.ts#canonicalToolCode`/`#isKnownToolCode` at `runner/dispatcher.ts:1408-1421`.
- **Engine mutation:** none on rejection; on recovery, single-writer mutations described in stages 4/5/7/8/10.
- **Scheduler / Night caller:** `MACHINE_BREAKDOWN`/dry pauses raised in machinery tick (`machinery-system.ts:262-290`); Night automation re-validates resume conditions (`engine/scheduler/index.ts#resumeWeatherPausedOrders:943-1130`, repaired-machine recovery `:1082-1130`); no auto-resume of operator pauses.
- **Persisted state + invariants:** `order.status`, `pausedReason`, `pausedDay`, `machine.outOfService`, `readyTick`; invariants validate `effectData`/status coupling (`engine/state/invariants.ts:462`).
- **Observation / alert:** `buildObservation` projects notices with `enablingTool` only when `noticeEnablingTool(code)` resolves (`engine/observe-views.ts:2212-2229`); actionable notices are sorted first, passive notices separate (`:2225-2229`); alerts `machine:cold_start`, `machine:laid_up`, `machine:mud` (`observe-alerts.ts:921-945`).
- **Ledger / NAV settlement:** no posting on rejection; recovery postings settle once as described in earlier stages.
- **Callers / rollback / duplicates / units:** dispatcher returns structured envelope with `ok:false` for rejection codes; three identical failing calls lock the phase (`runner/dispatcher.ts:1140-1152`) with `lockedUntilPhase`; harness cannot be crashed by bad args because shape/schema validation runs first (`:1154-1179`) and handler exceptions are classified (`:1384-1407`).

## Finding references

- `UT75-008` — multiple machine notices lack named enabling tools in observation (Medium).
- `UT75-002` — status cold-start risk inverted (High).
- `UT75-011` — `lay_up_machine` alias/schema mismatch (Low).
- `UT75-012` — canonical write bypass on cold exposure (Low).

*No dispatcher probe was run, so "cannot crash the harness" is a source-verified classification claim, not a runtime-probed result.*
