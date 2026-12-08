# Yard-runoff ditch-contamination farmer — agentic readiness audit

Narrow environmental lens: rain on an uncontained yard routes effluent toward the ditch and
raises contamination risk through a single conveyance share.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime: **not re-probed**.

## Overall verdict

**Not functional** for the yard-runoff lens. The routing helper computes a real share, but it
is never enabled in live play: the only Night caller (`scheduler/index.ts:2100-2106`) passes
no containment input, so `advanceDrainageNight` defaults to `yardRunoffTowardDitch: false,
contained: true` (`automation.ts:312-313`) and `yardRunoffRouting` always returns
`routedToDitch: false` (`tile-drainage.ts:695-697`). Even if enabled, the only effect is a
notice (`automation.ts:321,373-390`); the computed `contaminationRisk` is discarded and never
becomes a violation, complaint, cash cost or NAV change.

## Technical vs economic result

- Technical: helper and conveyance math are source-verified; the yard leg is unreachable and
  consequence-free.
- Economic: no yard-runoff cost can settle in a fixed-seed wet year, so there is no
  contained-vs-uncontained counterfactual to price. Not runtime-probed.

## Enhancement pass

Original verdict -> enhanced verdict: **Not functional -> Not functional** (unchanged; all five
findings re-verified, F78-5 re-graded Medium, one new Medium added: drainage Night reads
regime-blind `dailyWeather`). Counts: **4 confirmed / 1 corrected / 0 invalidated / 1 new**.
Runtime not re-probed; see `verification.md`.

## Stage index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Not functional |
| 2. Routing | [stage-2-routing.md](stage-2-routing.md) | Partially functional |
| 3. Conveyance | [stage-3-conveyance.md](stage-3-conveyance.md) | Partially functional |
| 4. Consequence | [stage-4-consequence.md](stage-4-consequence.md) | Not functional |
| 5. Profit | [stage-5-profit.md](stage-5-profit.md) | Not functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 2 High, 3 Medium, 0 Low
(original header said 1 Low; F78-5 was labelled Low/Medium and is re-graded Medium), plus 1 new
Medium from the enhancement pass.

## Verification

See [verification.md](verification.md).
