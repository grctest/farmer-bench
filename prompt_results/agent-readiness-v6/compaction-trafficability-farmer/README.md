# Compaction-and-trafficability farmer audit

Narrow strategy: a soil-structure guardian whose edge is timing and restraint -- staying off
wet fields, reopening them sooner with drainage, and relieving compaction.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime behavior: **not re-probed** (source-only audit).

## Overall verdict

**Partially functional.**

- Technical support: trafficability is computed from live soil water/temperature
  (`soilTrafficabilityReason`, `soil.ts:464`), the agronomy Night pass persists
  `field.trafficable` including tile-reopen, flood and override (`agronomy.ts:1412`-`:1416`,
  `:1506`), tile drainage has live Night callers (`applyTileBlowout` at
  `agronomy-field-weather.ts:191`), work windows advance at Night from
  `createLaborSystem` (`labor-system.ts:506`), and tillage policies are wired.
- Economic result: **not established.** No 365-day run.

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Wait-or-go | [stage-2-wait-or-go.md](stage-2-wait-or-go.md) | Partially functional -- no single shared gate |
| 3 Drainage assist | [stage-3-drainage-assist.md](stage-3-drainage-assist.md) | Fully functional (Night caller verified) |
| 4 Tillage interaction | [stage-4-tillage-interaction.md](stage-4-tillage-interaction.md) | Fully functional (source-verified) |
| 5 Compaction pricing | [stage-5-compaction-pricing.md](stage-5-compaction-pricing.md) | Fully functional (state increment vs cost separated) |
| 6 Windows | [stage-6-windows.md](stage-6-windows.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md) -- 0 Critical, 0 High, 2 Medium, 1 Low.
Verification: [verification.md](verification.md).

## Enhancement pass

Verdict unchanged: **Partially functional -> Partially functional**. Re-verified
counts: 3 confirmed / 0 corrected / 0 invalidated / 0 new. Severity counts
unchanged.
