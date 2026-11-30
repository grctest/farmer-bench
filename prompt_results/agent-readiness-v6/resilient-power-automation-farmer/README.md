# Resilient-power and automation farmer — agent readiness v6 (re-run)

**Re-run metadata:** Re-audited 2026-11-29 from direct reads at HEAD `b170effb` (prior snapshot `b22a8a34`). `power-system.ts`, `automation-assets.ts`, `operations.ts` and `infrastructure-assets.ts` (252 lines changed since prior) were re-opened in current owners. Prior text is **historical** only.

## Overall verdict: Partially functional

Technical support (**source-verified**): outage reporting, generator fuel/load arithmetic, Night automations, carry-over resume/cancel, asset purchase/service, failure gates and residual NAV are wired through the public surface. Three findings persist: `generatorUsable` ignores a fuelled power record once any `automationAssets` record exists without a live generator (M-39-1); asset ids use array length rather than a monotonic sequence (M-39-3, latent); `reportGridOutage` persists a caller `cause` verbatim (L-39-2). The observability half of M-39-1 is fixed — `get_power_status` now discloses installed switch condition and the purchase-install note.

Economic viability: **Not verifiable from source alone**; no fixed-seed persona run (no probe authorization).

## Persona parameters and evidence policy
- Seed `--seed 1` recorded, **not executed**; ruleset `standard`; default opening; 365-day horizon (1,460 ticks).
- Evidence: **source-verified**, **committed-artifact**, **historical**; **no runtime-probed** claim (no dispatcher probe, `bun test`, check chain, script, live provider).

## Scope
Uptime engineer: grid power backed by fuelled generator, irrigation timers and standing Night rules, preserved automation across carry-over. Land expansion, breeding and energy sales out of scope.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 (M-39-1) |
| Low | 2 (M-39-3, L-39-2) |
| Economic (not verifiable) | 1 (E-39-1) |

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
1. **M-39-1 (Medium)** — `generatorUsable` (`power-system.ts:124-141`) requires a live asset whenever `automationAssets` exists; a fuelled switch record without the asset cannot carry load. Status now names the enabling tool.
2. **M-39-3 (Low, latent)** — asset ids `AUTO-ASSET-${assets.length+1}` (`automation-assets.ts:172`); duplicate guard at `:154-161` and no removal path keep ids unique today.
3. **L-39-2 (Low)** — `reportGridOutage` persists caller `cause` verbatim (`power-system.ts:191`).

## Now-fixed / resolved item
- **M-39-1 observability half — FIXED.** `get_power_status` emits `installedSwitchConditionPct` and a purchase-install note (`operations.ts:1026-1037`). **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Medium 1, Low 2 open finding(s). Resolved: get_power_status installed-switch condition / purchase-install note (M-39-1 observability half). No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
