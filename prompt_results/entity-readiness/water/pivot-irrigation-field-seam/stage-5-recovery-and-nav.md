# Stage 5 — Recovery and NAV (pivot seam)

Verdict: **Partially functional** [source-verified]. A failed pass is visible with enabling tools and survives tick/year boundaries; water-right capital is counted once in NAV, but the serviced pivot has no NAV value of its own (SEAM-03).

Claim under test: a failed pass is visible as an enabling-tool alert, persists through the tick and year boundary, and pivot plus water-right NAV are counted once.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | Pass | `get_water_status` (`water.ts:117`), `get_field_status` (`observability.ts:498`), `manage_water_ops action:status` (`water-operations.ts:346-406`), `inspect_pivot` (`field-work.ts:503+`) are all registered, phase `*` or `M/A/E`, read-only status where applicable. |
| Reachable | Pass | Failed-pass notices are emitted by the writer with enabling tools: `PIPE_BURST_ACTIVE` / `WATER_RIGHT_EXPIRED` / `NO_WATER_RIGHT` carry `enablingTool: buy_water_right` or `repair_burst_pipe` (`water-rights.ts:1746-1794`); `fieldDecisionProjection.waterService` supplies `nextRejectionCode` + `enablingTool` (`observe-alerts.ts:3821-3881`). `applyReplantFieldCompletion` (`water-operations.ts:844-859`) is the live failed-stand replant path via `replantFieldWorkOrderAlias` (861-877). |
| Executed | Pass | `applyIrrigateCompletion` calls `failIrrigationOrder` on a missing/expired right (1788-1795) which stamps `settlementFailedReason` on the order (`water-rights.ts:1700-1720`); the burst gate adds a once-keyed notice without posting water/energy (1747-1759). The observation probe re-derives the first engine refusal from the real gate. |
| Effective | Pass | Notices and the advisory block disclose the exact blocker and the next tool; no silent no-op. Typed codes are exhaustively mapped to prose in `WATER_REJECTION_SENTENCES` (`observe-alerts.ts:3313-3330`). |
| Observable / recoverable | Pass | Alerts use `noticeEnablingTool`/`resolveEnablingTool` so text-only agents never follow phantom tool ids (`tools.md`, `enabling-tool-integrity.ts`); a capacity clamp returns `suggestedMm`/`remedies` for retry (`water-rights.ts:842-847`). |
| Settled / durable | Pass | Rights persist (default right has no expiry); `normalizeWater` resets `usedMl` once per crop-year using `lastIrrigationYearIndex/day` (`water-rights.ts:196-213`), so usage neither double-counts across years nor resets mid-year; `irrigationEvents` are bounded and retained across ticks (1951-1956). |
| NAV counted once | **Partial** | `scoring.ts#waterRightCapitalCents` (390-403) counts each non-expired held right once at `WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE = 1_000` × acres, exposed in `computeNav` (818, 906, 965) and `get_nav_breakdown`. No term reads `field.pivotUniformityPct` or the service outlay, so servicing an asset lowers cash 6,000c and raises no asset — SEAM-03. |
| Repeatable / economical | Partial (technical) | Recovery paths are idempotent (unique notice ids, `settlementFailedReason` guard); a second service at 100% is refused. Economic viability not probed. |

## Complete trace

- **Public tool / action / schema:** status reads `get_water_status` / `get_field_status` / `manage_water_ops status`; recovery `manage_water_ops action:pivot`, `buy_water_right`, `repair_burst_pipe`, `replant_field` alias.
- **Registration / availability:** `waterToolEntries`, `observabilityToolEntries`, `waterOpsToolEntries`, `infrastructureToolEntries`; no gating predicate on the status tools.
- **Handler:** `applyIrrigateCompletion` failure branches (`water-rights.ts:1746-1795`); `fieldDecisionProjection` (`observe-alerts.ts:3785-3882`); `applyReplantFieldCompletion` (`water-operations.ts:844`).
- **Engine mutation:** notices, `settlementFailedReason`, once-per-year `usedMl` reset, retained events; replant applies the priced playbook effect.
- **Scheduler / Night caller:** completion via scheduler (`scheduler/index.ts:2689`); year rollover handled by `normalizeWater` on the next water call, not by a separate Night job.
- **Persisted state / invariants:** `state.water`, `state.notices`, `state.workOrders`; `assertWater` invariants on rights/wells.
- **Observation / alert:** `waterService.nextRejectionCode/Reason/enablingTool`, status `pivots[]`, notices, `get_nav_breakdown` `waterRights` bucket.
- **Ledger / NAV settlement:** energy posted once per pass; water-right capital counted once at 1,000c/acre; pivot service has no NAV bucket (SEAM-03).
- **Exact source symbols:** `src/farmbench/engine/water-rights.ts#failIrrigationOrder`, `#normalizeWater`, `#waterPriorityAdvisory`; `src/farmbench/engine/observe-alerts.ts#WATER_REJECTION_SENTENCES`, `#waterRejectionEnablingTool`; `src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion`; `src/farmbench/engine/scoring.ts#waterRightCapitalCents`, `#computeNav`.
- **Evidence class:** source-verified (no runtime probe).

## Stage note

SF-01 from the prior audit is addressed in current source: typed feasibility codes, mapped sentences with enabling tools, and `applyReplantFieldCompletion` for the failed-stand path are all live. The remaining NAV gap (SEAM-03) means a careful agent is penalized on the score for servicing a pivot, even though the service improves the delivered-depth factor.
