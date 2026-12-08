# Lender-covenant and collateral farmer - agentic readiness audit

Overall verdict: **Partially functional**.

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).

- Technical result: lender/credit status, covenant evaluation, collateral
  pledge, review-window filing, guarantee pricing, distress events and
  disbursement settlement are registered and wired. One high-severity recovery
  defect: collateral released after payoff cannot be pledged again.
- Economic result: not established. No fixed-seed 365-day run was executed
  (runtime not re-probed).

Enhancement pass: 4 confirmed, 1 corrected (F-43-3 duplicate-marker sub-claim), 0 invalidated, 0 new. See [findings-and-fixes.md](findings-and-fixes.md).

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher
probe; `bun test`, check chain, model provider and lat CLI not run).

Evidence labels: **source-verified** (file:line), **committed-artifact**,
**runtime-probed**, **historical**. Nothing here is runtime-probed.

## Stage index

| Stage | Document | Gate summary |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | functional (read-only) |
| 2 Covenant tests | [stage-2-covenant-tests.md](stage-2-covenant-tests.md) | functional |
| 3 Collateral | [stage-3-collateral.md](stage-3-collateral.md) | partially functional (no re-pledge) |
| 4 Review windows | [stage-4-review-windows.md](stage-4-review-windows.md) | partially functional (no unfreeze) |
| 5 Guarantees | [stage-5-guarantees.md](stage-5-guarantees.md) | functional |
| 6 Distress interaction | [stage-6-distress.md](stage-6-distress.md) | functional |
| 7 Credit access | [stage-7-credit-access.md](stage-7-credit-access.md) | not verifiable (source-only) |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
