# Stage 5 — Renewal and exit

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days. Evidence labels: **source-verified** / **committed-artifact** / **historical**; no claim is **runtime-probed**.

## Complete trace

| Gate | Source-verified evidence | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Reachable | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Executed | `src/farmbench/runner/dispatcher.ts#invokeTool` validates via `src/farmbench/runner/tool-validation.ts#validateToolArgs`, normalizes keys via `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, then calls `tool.invoke`. `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on committed state. | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Effective | `leaseNoticeRequiredDay` = day 185; `leaseRenews` wraps `leaseRenewsAutomatically` (null or late notice renews); `missedNoticeRecurrenceDay` tracks the next deadline; `renewLeasesOnNoticeDay` re-prices and re-stamps renewal days. | `src/farmbench/engine/leases.ts#leaseNoticeRequiredDay` | source-verified |
| Observable / recoverable | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Settled / durable | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |
| Repeatable / economical | A second cycle is structurally available through the same public tool path; 365-day economics are **not verifiable** from source alone. Reference scripted baseline is unprofitable on seeds 1-3 (committed-artifact). | `README.md` | source-verified / committed-artifact |

## Evidence matrix

| Check | Public tool/action & schema | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| Full loop | `give_lease_notice`, `terminate_lease`, `request_rent_renegotiation`, `get_lease_status`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | Notice records are application keys `lease_notice:<id>:<day>`; `renegotiateLeaseRent` uses engine terms and clamps caller rent; termination marks the agreement and releases parcel/field tenure. | `renewLeasesOnNoticeDay` and `settleDueCropShare` are called from `lending-night.ts`; late rent docks landlord reputation once per lease/day via an idempotency application key. | `state.leases.agreements`, `programsState.applications` notice keys, `state.land.parcels` tenure. | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/leases.ts#leaseNoticeRequiredDay`; `src/farmbench/engine/leases.ts#leaseRenews`; `src/farmbench/engine/leases.ts#missedNoticeRecurrenceDay`; `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`; `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent` | source-verified | Fully functional |

## Gate assessment

Source-verified: day-185 notice, automatic renewal on missed notice, rent renegotiation and field/parcel release are wired to live Night callers. A narrow edge exists where agreements without `parcelId` and without a notice record are skipped by the renewal loop, but within a 365-day horizon this does not block the persona.

No current source-verified finding is recorded for this stage. Prior-audit claims marked historical in [verification.md](verification.md) were re-derived from current source.

Regression scenarios and exact fixes are in [findings-and-fixes.md](findings-and-fixes.md).
