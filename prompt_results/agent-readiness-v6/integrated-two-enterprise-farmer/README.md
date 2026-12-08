# Integrated two-enterprise farmer audit

Audit of two linked enterprises sharing seams over one season, using the
bees-orchard loop (pollination → crop quality → honey) as the primary pair and
cattle-forage (forage → herd → manure → fields) as the parallel path.

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized; no `bun test`/check chain/model provider run)

## Overall verdict: **Not verifiable**

Enhancement pass: original verdict -> enhanced verdict: **Not verifiable -> Not
verifiable** (unchanged). Re-verification confirmed F19-A and the F19-02
resolution, corrected one citation in the F19-01 resolution note, and found no new
source-proven defect. Counts: confirmed 2, corrected 1, invalidated 0, new 0.

Technical support: both domains coexist in one `FarmState`, the bees placement is
persisted and read by crop pollination, honey harvest feeds a graded saleable lot,
manure returns to the shared nutrient ledger, and the scheduler owns shared
capacity. No defect was proven in this window. But without a runtime probe the
end-to-end integration success cannot be claimed, and the prior F19-02 lead no
longer reproduces in source.

Economic result: **not established**. No runtime run; no persona-profitability claim.

## Stage index

| Stage | Document | Result |
| --- | --- | --- |
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional (source-supported) |
| 2. Shared input | [stage-2-shared-input.md](stage-2-shared-input.md) | Fully functional (source-supported) |
| 3. Partner enterprise work | [stage-3-partner-work.md](stage-3-partner-work.md) | Fully functional (source-supported) |
| 4. Return flow | [stage-4-return-flow.md](stage-4-return-flow.md) | Fully functional (source-supported) |
| 5. Work-order interaction | [stage-5-work-order-interaction.md](stage-5-work-order-interaction.md) | Fully functional (source-supported) |
| 6. Sales | [stage-6-sales.md](stage-6-sales.md) | Fully functional (source-supported) |
| 7. Profit, invariants, repeatability | [stage-7-profit-invariants-repeatability.md](stage-7-profit-invariants-repeatability.md) | Not verifiable (no runtime) |

Findings: [findings-and-fixes.md](findings-and-fixes.md)  
Verification: [verification.md](verification.md)

## Finding summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 1 |
