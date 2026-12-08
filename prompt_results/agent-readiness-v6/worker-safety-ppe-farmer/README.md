# Worker-safety and PPE farmer — audit index

Narrow-lens audit of the injury-prevention persona (certify operators, stock PPE, manage heat
and strain, gate bin entry, keep workers-comp costs down).

## Overall verdict

**Partially functional -> Partially functional (unchanged).**

- **Technical support:** safety status, certification, PPE purchase, heat/strain rolls, bin
  entry and labour filings are registered and wired to the Night labour pass. Confined-space
  entry is caller-independent. Two material gaps remain: Night filing enforcement only runs
  after the agent first touches the compliance seam, and PPE protection is all-or-nothing
  regardless of crew coverage.
- **Economic result:** **Not established.** No fixed-seed 365-day dispatcher probe was
  authorized.

## Fixed evidence setup

| Item | Value |
| --- | --- |
| Seed | 42 |
| Ruleset | current |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Runtime | **not re-probed** |

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Certification](stage-2-certification.md)
3. [PPE](stage-3-ppe.md)
4. [Heat and ergonomics](stage-4-heat-ergonomics.md)
5. [Bin entry](stage-5-bin-entry.md)
6. [Employment](stage-6-employment.md)
7. [Profit](stage-7-profit.md)

## Findings summary

| Id | Severity | Title |
| --- | --- | --- |
| WSP-01 | High | Labour-compliance Night enforcement is skipped until the seam exists |
| WSP-02 | Medium | PPE hazard factor ignores crew coverage |
| WSP-03 | Low | PPE line-cap check rejects a merge into an existing line |
| WSP-04 | Low | Strain readout uses configured shift length, not hours worked |
| WSP-05 | Low | Unfiled-obligation notice promises further liability that is not charged (corrected: the remainder is collected at filing; only Night accrual is missing) |
| NEW-01 | Low | Night injury discount is certification-any, not task-matched |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Enhancement pass

All five original findings re-verified against current source: 4 confirmed, 1 corrected
(WSP-05), 0 invalidated, 1 new (NEW-01 Low). Verdict unchanged; runtime not re-probed.
