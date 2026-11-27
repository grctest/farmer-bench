# Stage 4 — Rent and settlement

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days. Evidence labels: **source-verified** / **committed-artifact** / **historical**; no claim is **runtime-probed**.

## Complete trace

| Gate | Source-verified evidence | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Reachable | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Executed | `src/farmbench/runner/dispatcher.ts#invokeTool` validates via `src/farmbench/runner/tool-validation.ts#validateToolArgs`, normalizes keys via `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, then calls `tool.invoke`. `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on committed state. | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Effective | `leaseRentDueToday` / `payableLeaseInstallmentCents` for fixed; `settleDueCropShare` consumes the lot through `sellSpotLot` and posts the landlord split; `leaseRentNight` posts fixed installments on days 1 and 215. | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` | source-verified |
| Observable / recoverable | `get_upcoming_obligations` uses `upcomingObligationItems`, which omits `crop_share_settlement` (F20-01); `get_lease_status` discloses the agreement and rent. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Settled / durable | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |
| Repeatable / economical | A second cycle is structurally available through the same public tool path; 365-day economics are **not verifiable** from source alone. Reference scripted baseline is unprofitable on seeds 1-3 (committed-artifact). | `README.md` | source-verified / committed-artifact |

## Evidence matrix

| Check | Public tool/action & schema | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| Full loop | `settle_crop_share` (M/A/E) with a hand-written closed schema; fixed rent has no public settle tool. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | Flex: engine-derived cycle/revenue/trigger, rent floored at `annualRentCents`; crop-share: requires real graded `bu` lot, engine price from `cropShareLotPriceCents`, `quantity` bounded by lot, 50/50 split. All caller economics are collected in `ignoredArgs`. | `settleDueCropShare` is called from `finance/lending-night.ts`; `leaseRentNight` from `finance-system.ts` (ninth in Night order). | `state.scheduled` item kind `crop_share_settlement`; `programsState.funds` carries per-item settlement metadata and is cleared after settlement. | `get_upcoming_obligations` uses `upcomingObligationItems`, which omits `crop_share_settlement` (F20-01); `get_lease_status` discloses the agreement and rent. | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/tools/registry/leases.ts#leasesToolEntries`; `src/farmbench/engine/lease-engine.ts#settleDueCropShare`; `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`; `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`; `src/farmbench/engine/lease-shared.ts#leaseInstallments` | source-verified | Partially functional |

## Gate assessment

Source-verified: the money-mint is gone and exactly-once posting is enforced by lot consumption and a cleared scheduled item. Two current defects remain: F20-01 (share settlement absent from payable wall) and F20-02 (flex revenue from cumulative whole-farm crop sales). F20-03 records the misleading schema surface.

## Findings touching this stage

- **F20-01 (Medium):** `settle_crop_share` schedules items of kind `crop_share_settlement`, but `upcomingObligationItems` only admits `contractor_booking`, `lease_payment` and `coop_capital_call`; the pending flex/crop-share rent is absent from `get_upcoming_obligations` payable wall.
- **F20-02 (Medium):** Flex settlement revenue is `Math.max(0, accountBalanceCents(state.ledger, "crop_sales"))`, i.e. cumulative whole-farm crop-sales revenue across all leases and years, not revenue attributable to the leased acreage or the current year; landlord rent can be inflated by unrelated sales.
- **F20-03 (Low):** The exported `settle_crop_share` inputSchema still admits `bushels`, `quantity`, `price`, `priceCentsPerUnit`, `landlordSharePct`, `inputCostCents`, `revenueCents`, `triggerCents` and `flexSharePct`; the handler collects them into `ignoredArgs`. A provider can express caller economics that are silently discarded, which is materially misleading after the caller-trust remediation.

Regression scenarios and exact fixes are in [findings-and-fixes.md](findings-and-fixes.md).
