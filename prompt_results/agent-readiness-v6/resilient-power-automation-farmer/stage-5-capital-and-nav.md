# Stage 5 — Capital and NAV

Stage verdict: **Partially functional**. Evidence: **source-verified**.

## Scope
`buy_automation`, `buy_sensor`, `get_nav_breakdown`; equipment/cash postings, condition-based residual value, sensor residuals, forced-liquidation haircuts, no double count.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | purchase/status tools registered once. | source-verified |
| Reachable | scale/cash gates; duplicate guard per kind/link. | source-verified |
| Executed | `buyAutomationAsset` posts equipment/cash once. | source-verified |
| Effective | residual value by condition; NAV buckets assembled. | source-verified |
| Observable/recoverable | `UNKNOWN_PRODUCT`, `ALREADY_INSTALLED`, `SCALE_NOT_MET`, `INSUFFICIENT_FUNDS`. | source-verified |
| Settled/durable | balanced posting; unique asset ids (latent risk). | source-verified — M-39-3 |
| Repeatable/economical | no double count; id formula array-length-derived. | source-verified — M-39-3 |

## Complete trace
- **Tool/action and schema:** `buy_automation`, `buy_sensor`, `get_nav_breakdown`.
- **Handler:** `tools/registry/infrastructure.ts` / `shop.ts` entries.
- **Engine mutation:** `automation-assets.ts#buyAutomationAsset:142` appends asset with `AUTO-ASSET-${assets.length+1}`.
- **Scheduler/Night caller:** Night condition wear/service.
- **Persisted state/invariants:** `MAX_AUTOMATION_ASSETS`; `assertInfrastructureState`.
- **Observation/alert:** infrastructure status with condition.
- **Ledger/NAV:** `equipment` debit / `cash` credit; `automationCapitalCents`/`sensorCapitalCents` in `assembleNav`.
- Exact symbols: src/farmbench/engine/automation-assets.ts#buyAutomationAsset:142 / #serviceAutomationAsset; src/farmbench/engine/scoring.ts#automationCapitalCents / #sensorCapitalCents / #assembleNav.

## Positive path
Buy one generator and one controller; assert balanced postings and NAV residuals with no double count.

## Negative / guard path
Buy a duplicate asset; assert `ALREADY_INSTALLED` and no posting (id reuse only after a future removal: M-39-3).

## Findings raised in this stage
M-39-3 (Low, latent).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
