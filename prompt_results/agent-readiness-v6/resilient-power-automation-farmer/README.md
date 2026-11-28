# Resilient-power and automation farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC). Prior v6 deliverables were dated 2026-11-27 (committed at `265dcc16`); every claimed gap was re-verified by direct reads after `d65e9624` and `b22a8a34`. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: outage reporting, generator fuel arithmetic, automation rules/assets, Night automations, carry-over resume and capital/NAV accounting are source-supported. Three defects remain: `generatorUsable` still gates on a live installed transfer-switch asset when the automation seam exists (M-39-1, now partially disclosed by `get_power_status`), asset ids derive from array length (M-39-3, latent), and `reportGridOutage` persists caller `cause` verbatim (L-39-2).

Economic viability: **Not verifiable from source alone.** No fixed-seed persona run was executed.

## Persona parameters and evidence policy

- Seed: `--seed 1` (persona parameter recorded; dispatcher run NOT executed).
- RulesetId: `standard`; livestock detail: `herd`; opening scenario id: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Scope

Uptime engineer: generator fuel and transfer, irrigation timers and standing Night rules, carry-over resilience, failure drills. No land expansion, breeding or energy-sales audit.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 2 |
| Economic (not verifiable) | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Power | Partially functional | [stage-2-power.md](stage-2-power.md) |
| 3 | Automation rules | Fully functional by source | [stage-3-automation-rules.md](stage-3-automation-rules.md) |
| 4 | Carry-over | Fully functional by source | [stage-4-carry-over.md](stage-4-carry-over.md) |
| 5 | Capital and NAV | Partially functional | [stage-5-capital-and-nav.md](stage-5-capital-and-nav.md) |
| 6 | Failure drills | Fully functional by source | [stage-6-failure-drills.md](stage-6-failure-drills.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. M-39-1 (**Medium**) — `generatorUsable` (`power-system.ts:135-140`) returns false whenever `automationAssets` exists without a live `generator_auto_transfer` asset; `get_power_status` now discloses `installedSwitchConditionPct` and a purchase-install note, so the observability half of the finding is resolved but the helper gate remains.
2. M-39-3 (**Low**) — `buyAutomationAsset` ids are `AUTO-ASSET-${assets.length + 1}` (`automation-assets.ts:172`); a duplicate guard now exists and no removal path exists, so this is latent.
3. L-39-2 (**Low**) — `reportGridOutage` persists caller `cause` verbatim (`power-system.ts:191`).

## Now-fixed / re-verified fixed items

- **M-39-1 (observability half) — FIXED (re-verified).** `get_power_status` now emits `installedSwitchConditionPct` plus an explicit note that the transfer switch is installed at purchase (`operations.ts:1018-1043`). The hidden-prerequisite complaint no longer holds; the helper gate itself is unchanged. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
