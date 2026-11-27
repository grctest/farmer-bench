# Findings and fixes — solo do-it-yourself farmer

Severity: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift).

## SOLO-01 — High — no-hire economics unverified

**Finding (source-verified + committed-artifact).** No fixed-seed no-hire margin is published. `src/farmbench/runner/scripted.ts#runScriptedFarmYears` and the published reference are dated mixed-enterprise artifacts unprofitable on seed 1 (`README.md:3–5`). No dispatcher probe was run.

**Fix.** Add a seed-1 no-hire driver with asserted positive NAV and terminal day 365.

**Regression scenarios.** Positive: owner-only run ends with balanced ledger and positive NAV. Negative: injury-driven order cancellation is visible as a quantified NAV loss.

## SOLO-02 — Medium — `rest_until_fit` recovery is dispatcher-owned and not predictable

**Finding (source-verified).** `rest_until_fit` is registered in `tools/registry/labor.ts#laborToolEntries` but its day advance is owned by `runner/dispatcher.ts` (`tool-catalog.md:47`), with horizon clamping and critical-alert wake. `get_owner_status` does not publish expected recovery days or wake conditions, so a solo agent cannot plan around it.

**Fix.** Publish `expectedRecoveryDays` and `criticalWakeConditions` in `engine/owner-exposure.ts#ownerStatusPayload` and surface them through `get_owner_status`.

**Regression scenarios.** Positive: status predicts recovery length matching the actual `rest_until_fit` result. Negative: a request beyond day 365 is clamped and reported.

## SOLO-03 — Medium — owner capability map is a static registry-name table outside the dispatcher

**Finding (source-verified).** `src/farmbench/engine/owner-exposure.ts#OWNER_CAPABILITY_TOOLS` (line 137) maps tool names to capabilities; the dispatcher consumes it in its guard chain (`lat.md/tools.md`). A newly registered hazardous tool without a map entry is un-attributed, and a renamed tool is silently unblocked.

**Fix.** Add a registry-name integrity check at tool-registry install time using the pattern in `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`.

**Regression scenarios.** Positive: every hazardous tool name resolves in the capability map. Negative: an unknown tool name fails a static gate rather than silently bypassing injury blocks.

## SOLO-04 — Medium — auto-cancel can destroy resumable work during long injury recovery

**Finding (source-verified).** `engine/scheduler/carry-over.ts#AUTO_CANCEL_PAUSED_DAYS = 21` (line 30) and `OVERDUE_AUTO_CANCEL_DAYS = 21` (line 48) apply while an owner may be unavailable for `OWNER_RECOVERY_DAYS`; `get_work_orders` does not expose `daysPaused`/`autoCancelInDays`.

**Fix.** Suppress auto-cancel while `isOwnerUnavailable()` is true and publish the countdown in work-order rows.

**Regression scenarios.** Positive: a weather-paused order survives a multi-day owner rest. Negative: a genuinely stale order cancels with sunk cost visible.

## SOLO-05 — Low — `crewHint` is optional advice but reads as a prerequisite

**Finding (source-verified).** `get_profit_levers`/observation can point at `hire_worker`, which is out of persona. No `optionalAdvice` flag distinguishes it from a required enabling tool.

**Fix.** Label `crewHint` entries with `optionalAdvice: true` in `buildObservation`.

**Regression scenarios.** Positive: a no-hire run ignores `crewHint` and still completes. Negative: an owner-capacity rejection names a scope-reduction tool, not `hire_worker`.

## Verified working (no finding)

- Owner capacity derived from owner hours + serviceable fleet (`scheduler/capacity.ts:194,370,483`).
- `autoResumeDecision` called from Night scheduler and tools (`scheduler/index.ts:1445,1526`; `tools/registry/scheduler.ts`).
- Clock guard chain, sleep clamp and round limits live (`runner/dispatcher.ts:1319,1519`; `runner/phase-controller.ts:26,53`).
- Owner wellbeing Night passes live (`labor-system.ts:424,760,1254`).
- `advance_one_day`, `rest_until_fit` registered (`tools/registry/labor.ts`).
- Shared sale gates and engine prices (`livestock-sale-gate.ts:274`, `market-sale-paths.ts:205`).

## Evidence limits

All findings source-verified; runtime not re-probed. No `bun test`, full check chain or live model run. Persona profitability not established.
