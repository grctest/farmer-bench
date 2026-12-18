# Verification

## Audit controls honored

- **No tests run.** No `bun test`, `npm test`, CI, full check chain, or harness command was executed, per operator instruction.
- **No subagents / nested helpers.** All work performed in this session.
- **No live model / LLM API.** No provider invoked.
- **No source-modified.** No code, tests, catalogs, config or `lat.md/` docs changed. Only report markdown in this folder was written.
- **No fixed-seed dispatcher probe.** Not authorized. **Runtime behavior was not re-probed.** All findings are source-derived; none claims runtime success.
- **Source-first.** Findings were formed from `lat.md/` design docs + root `README.md`/`CHANGELOG.md` first, then derived from current `src/farmbench`. The prompt's "Current implementation notes" were used only as historical leads (no earlier report existed in the target folder — it was created for this run).

## Run parameters for evidence

| Parameter | Value | Source |
|---|---|---|
| Seed | N/A — no run executed | operator constraint; no dispatcher probe |
| Ruleset | `realism_v1` (only ruleset) | `engine/run-config.ts:233` |
| Opening scenario | default `createRun` opening | `engine/facade.ts#createRun` |
| Livestock detail | `individual` (default) | `engine/run-config.ts#resolveLivestockDetail` 128-139 |
| Horizon | 365 days / 4 phases / 1,460 ticks | `core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`; `lat.md/simulation.md#Phase clock` |
| Committed artifact (lead only) | `docs/reference/scripted-year-baseline.json`, 120 lenses, seed 3 | `lat.md/scoring.md#NAV and counterfactual evidence`; **committed-artifact**, dated, not a persona run and not re-probed |

## Symbol-to-claim verification ledger

| Verified claim | Class | Current symbol(s) |
|---|---|---|
| One registry, duplicate throws | source-verified | `tools/registry.ts#TOOL_BY_NAME` (912); `#TOOL_REGISTRY`, `#providerVisibleTools` (968), `#exportToolSchemas` (1157) |
| Availability gating | source-verified | `tools/registry.ts#availableToolsForState` (1054), `LIVESTOCK_ONLY_TOOLS` (1041), `isAgentAdmitted` |
| Schema/normalization/validation | source-verified | `registry.ts#fallbackInputSchema`/`#withRequiredArgs`/`#REQUIRED_TOOL_ARGS` (495), `input-schema-fallbacks.ts#fallbackArgKeysFor`, `registry-types.ts#normalizeToolArgKeys` (354), `runner/tool-validation.ts#validateToolArgs`, `runner/dispatcher.ts#invokeToolCore` |
| Orientation reads live | source-verified | `registry/foundation.ts#get_herd_status` (137) + `replacementTargetForHerd` (470); `registry-livestock-depth.ts#getGeneticsStatus` (911, call 955); `observe.ts#SalesCullObservation` (2267); `markets.ts#get_processor_queue` (2086) |
| Cull value state-derived, caller ignored | source-verified | `livestock-breeding.ts#cullValueCents` (87), `#defaultCullPriceCentsPerHead` (145); `livestock-cohorts.ts#cullClassForHerd` (1511); `livestock-ration.ts#cullPriceCurve` (1451); `registry-livestock.ts#cullQuoteForHerd` (2587); `animal-care.ts#cull_livestock` (1057-1086) |
| Night cull/dry-off drivers run | source-verified | `livestock-tick.ts#advanceHerdForTick`: `advanceHerdGestation` (783), `dairyTankTick` (1544), `updateLivestock` (1613); `dairy-operations.ts#shouldDryOff` (1109) |
| Buy caps/cash/honest baselines | source-verified | `registry-livestock-sales.ts#buyLivestock` (1812), `HERD_CAPACITY_CAPS` (1636), `checkHousingCapacity` (1903), `getGeneticsStatus` id high-water via `appendHerdMovement`; `housing.ts#checkHousingCapacity` |
| Dairy premium from persisted state | source-verified | `dairy-operations.ts#dairyReplacementValuation` (360); `registry-livestock.ts#buyLivestock` (3476, strip 3499-3508, call 3517) |
| Arrival standstill / certificate / withdrawal | source-verified | `livestock-husbandry.ts#ARRIVAL_STANDSTILL_DAYS`=6 (1363), `#arrivalStandstill` (1378); `livestock-movements.ts#issueMovementCertificate` (258); `livestock-health.ts#checkLivestockSaleAllowed`; `livestock-sale-gate.ts#livestockSaleGate` (471) |
| All-outlet gate parity | source-verified | 7 live callers of `livestockSaleGate` enumerated in `stage-5-cull-outlets.md` |
| Auction/processor economics engine-derived | source-verified | `livestock-processing.ts#auctionFeeSchedule` (541), `#AUCTION_BID_SPREAD_FRACTION`=0.16 (42), `#DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`=500 (51), `#processorDailyCapacity` (73), `#withProcessorSlotBooking` (227), `#processorPickupFromSale` (489), `#processorDeliverySlots` (807) |
| Settlement / NAV / invariants | source-verified | `engine/ledger.ts#postLedgerEntry`/`#accountBalanceCents`; `engine/livestock-value.ts#removeHeadAndValue` (140); `engine/scoring.ts#scoreFarmRun`/`#computeNav`; `state/invariants.ts#assertStateInvariants`; `state/invariants-livestock.ts#assertLivestock` |
| Replacement pressure read-only | source-verified | `livestock-genetics.ts#replacementTargetForHerd` (609); callers `foundation.ts:470`, `registry-livestock-depth.ts:955` only |
| Broken deadstock remedy | source-verified | `livestock-sale-gate.ts:134`; `registry-livestock-followups.ts:598`; `animal-care.ts:772-789` |
| Procedure pricing shared | source-verified | `livestock-sale-gate.ts#procedureAdjustedSaleCents` (145), used `registry-livestock.ts:2617,2797`; `livestock-welfare.ts#WELFARE_MINIMUM_STANDARD` (21, canonical 50) |

## Claims deliberately not asserted

- That any dispatcher path succeeds at runtime (no probe).
- That seed 1 (or any seed) is profitable for this persona: published reference attempts on seed 3 are `profitable:false` (**committed-artifact** / **source-verified** via `lat.md/scoring.md`), and a different persona's profitability is not transferable.
- That a second 365-day cycle completes without harness faults — requires a run.
- Anything from `plans/` or `deferred/`, which were not read per prompt §1.

## Resolved since prior audit

- **DC-02 resolved:** `replacementTargetForHerd` has two live read callers (`foundation.ts:470`, `registry-livestock-depth.ts:955`). Not re-reported as open; residual downgraded to F4 (Low).
- **DC-01 not reproducible at public facade:** first dairy herd strips caller `lactating`/`lactationDay`; restock echoes them in `ignoredArgs`; premium derived from persisted state via `dairyReplacementValuation`. Residual coupling reported as F1 (Low), not DC-01.
- **Still-open item confirmed at current owner:** F2 at `livestock-sale-gate.ts#livestockSaleEnablingTool` line 134 (the agent-facing refusal hint still names `manage_livestock action:depopulate`, while the effective remedy is `husbandry_task task=dispose`).

## Final classification

- **Overall verdict:** Partially functional.
- **Technical support:** Partially functional — core buy/cull/replace/settle loop works; one recovery hint wrong (F2), two observability gaps (F3/F6), one advisory-only mechanic (F4), one structural premium-source coupling (F1), one advisory quote upgrade (F5).
- **Economic result:** Not verifiable — unit economics source-derived; persona-season profitability not re-probed.
