# Lime-and-pH farmer audit

Narrow strategy: a pH manager whose edge is correction -- testing soil, applying stale-aware
lime, and lifting nutrient sufficiency so fertility spending converts to yield.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime behavior: **not re-probed** (source-only audit).

## Overall verdict

**Partially functional.**

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).

- Technical support: soil testing, per-zone lime recommendation, lime ordering and a
  spreader-gated `apply_lime` work order exist and mutate persisted soil pH
  (`applyLime`, `soil.ts:719`; `applyLimeWorkOrder`, `crop-operations.ts:639`). pH feeds
  `phQualityFactor` (`soil.ts:737`) and the soil-grading quality factor
  (`soil-grading.ts:533`). Staleness is horizon-scoped with an explicit
  `PAYBACK_BEYOND_HORIZON` disclosure (`soil-grading.ts:443`).
- Economic result: **not established.** No 365-day run; lime payback cannot be proven from
  source.

Enhancement pass: 5 confirmed (LP-01..LP-05), 0 corrected, 0 invalidated, 1 new (NEW-01, Medium - lime inventory over-booking). See [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Testing | [stage-2-testing.md](stage-2-testing.md) | Fully functional (source-verified) |
| 3 Recommendation | [stage-3-recommendation.md](stage-3-recommendation.md) | Partially functional (VRA suffix unsupported) |
| 4 Application | [stage-4-application.md](stage-4-application.md) | Partially functional (no test precondition; ceiling only at creation) |
| 5 Sufficiency | [stage-5-sufficiency.md](stage-5-sufficiency.md) | Fully functional (source-verified channel) |
| 6 Cost control | [stage-6-cost-control.md](stage-6-cost-control.md) | Partially functional -- budget is caller-authored |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md) -- 0 Critical, 0 High, 3 Medium (LP-01, LP-02, NEW-01), 3 Low.
Verification: [verification.md](verification.md).
