# Stage 1 — Orientation

Before enrolling anything, the agent needs to see enrolled enterprises, credit balances, verification status and NAV treatment. The dedicated read tool is healthy and correctly read-only, but the general observation surface has **no ecosystem view at all**: no alerts, no deadlines, no opportunity for credits, and no field-level practice evidence. The agent can query credits only if it already knows to call `get_ecosystem_markets`.

## What works

- `get_ecosystem_markets` is registered as `ecosystemTool` in `src/farmbench/tools/registry/advanced-systems.ts:172-204` and included once in `advancedSystemsToolEntries` (`:1726`). It is `readOnly: true` (`:179`) — the prior advisory-only round-consumption defect CE-11 is closed — and phase `*`, so it is callable in every interactive phase.
- It returns every `EcosystemMarketRecordState` plus a per-record `navCents` computed by `ecosystemNavCents` (`src/farmbench/engine/ecosystem-markets.ts:313-322`) and a `totalNavCents` sum (`advanced-systems.ts:190-201`). This is the one place where the documented "credits carry into NAV" claim is visible. [[lat.md/marketing-channels#Ecosystem markets]]
- `get_land_enterprise_status` is registered in `src/farmbench/tools/registry/land-enterprises.ts:69-88` as `readOnly: true`, exposing active enrollments plus an alert count; the underlying `landEnterpriseAlerts` (`src/farmbench/engine/land-enterprises.ts:478-510`) is also wired into the main observation at `src/farmbench/engine/observe.ts:951`, so conservation-easement duties do surface as alerts. [[lat.md/land-water#Reconsidered land enterprises]]
- Tool discovery is stable: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]] assembles `landEnterpriseToolEntries` (`:136`), `programsToolEntries` (`:148`) and `advancedSystemsToolEntries` (`:180`) once each; [[lat.md/tool-catalog#Info, compliance, and systems]] points the agent at the advanced group.

## What is broken or missing for an AI agent

- **No ecosystem alerts.** `buildObservation`'s `allAlerts` list (`src/farmbench/engine/observe.ts:936-973`) aggregates ~30 domain alert sources — including `landEnterpriseAlerts` at `:951` — but none for ecosystem records, verification outcomes, unsettled credits, clawbacks or approaching contract end. An agent that never calls `get_ecosystem_markets` cannot discover that credits exist.
- **No ecosystem deadlines.** `namedDeadlines` (`observe.ts:1686-1929`) projects contract, insurance, certification, lease and compliance dates but never `EcosystemMarketRecordState.endsYearIndex/endsDay` or `permanenceYears`. The 3–5 year contract ends and 3–10 year permanence windows are outside the scored year, but the agent is never told they exist. [[lat.md/tools#Observations]]
- **No ecosystem opportunity.** `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts`) has a `land_enterprise` entry (`:199-201`) but no `enroll_ecosystem_market` / `verify_ecosystem_credits` entry, so the bounded four-item opportunity list cannot nudge the agent toward credits.
- **The land-enterprise opportunity is inverted.** `profitableOpportunityScore` for `land_enterprise` (`profit-opportunities.ts:446-449`) returns 25 points only when `enrollments.length > 0`; before enrolling — exactly when the hint is needed — it scores 0. [[lat.md/tools#Observations]]
- **No field-practice evidence in observation.** `FieldObservation` (`observe.ts:173-190`) publishes soil water/temp, trafficability, GDD, tillage, compaction, nitrate, residue and intercrop companion, but not `enterpriseUse`, not a cover-crop / nutrient-management / habitat-strip flag, and not the operations-log entries that a verifier would need. The agent cannot tell from a field read whether a program's `practice` and `eligible_crop_ids` are satisfied.
- **NAV figures are display-only.** `navCents` in `get_ecosystem_markets` comes from `ecosystemNavCents`, which has no production caller outside this tool (definitive repo scan). It is not a scored NAV bucket; see [stage-6-nav.md](stage-6-nav.md).
- **`get_land_enterprise_status` reports only a count.** Its `data.alerts` is `landEnterpriseAlerts(state).length` (`land-enterprises.ts:85`), not the alert objects or an `enablingTool`, so the dedicated read cannot explain *what* duty is due.

## How to fix

- Add an `ecosystemAlerts()` source to `buildObservation` (`observe.ts:936-973`) covering `enrolled` records nearing verification, `verified` but unsettled records, `rejected` records, cancelled records and clawback notices, each with `enablingTool: 'verify_ecosystem_credits' | 'settle_ecosystem_credits' | 'cancel_ecosystem_enrollment'`.
- Extend `namedDeadlines` (`observe.ts:1686-1929`) with `ecosystem:${record.id}:verification`, `:settlement`, `:expiry` and `:permanence` entries derived from `endsYearIndex/endsDay`, `lastVerificationYearIndex` and `permanenceYears`.
- Add `enterpriseUse`, `practiceFlags` and `loggedActions` to `FieldObservation` (`observe.ts:173-190`) and add `enroll_ecosystem_market` to the opportunity catalog with a gate based on *eligible but not yet enrolled* fields; invert the `land_enterprise` gate at `profit-opportunities.ts:446-449`.
- Return full alert objects and `enablingTool` from `get_land_enterprise_status` (`src/farmbench/tools/registry/land-enterprises.ts:79-87`), and mark ecosystem deadlines with the enabling tool so a text-only agent can act.

## Evidence

Source-verified: `advanced-systems.ts:172-204,1710-1731`; `observe.ts:173-190,936-973,1686-1929`; `profit-opportunities.ts:199-201,446-449`; `land-enterprises.ts:85,478-510`; `registry/land-enterprises.ts:69-88`; `registry.ts:136,148,180,359`. Runtime dispatcher probe unavailable (environment EIO); see folder README.
