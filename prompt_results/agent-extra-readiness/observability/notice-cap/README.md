# Notice-cap farmer audit

Lens: notice truncation and id-sort semantics keep the agent's view stable and honest.

## Verdict

**Partially functional -> Partially functional (unchanged by the enhancement pass).** The 100-notice bound exists and is actionable-first, the retained list is id-sorted, and `noticeCount` reports the total. However, notices carry no severity, so once more than 100 actionable notices exist the dropped ones are chosen by id-tail order rather than importance; synthetic cold-exposure notices are appended after the cap, so the cap and its counts can disagree; and unpadded dedup suffixes make the id order stable but not numeric.

## Technical vs economic result

- Technical: source-verified cap, sort and count paths. See `stage-*.md`.
- Economic: a `--seed 1` 365-day run was **not re-probed**; no claim is made about whether the drops cost profit, only that the agent cannot tell which dropped notice mattered.

## Index

| File | Stage |
| --- | --- |
| `stage-1-tool-exposure.md` | observe tool registered/routed |
| `stage-2-notice-production.md` | emitters and `uniqueNoticeId` |
| `stage-3-cap-mechanics.md` | last-100 vs actionable-first slice |
| `stage-4-id-sort-semantics.md` | stable id ordering |
| `stage-5-count-integrity.md` | `noticeCount` vs truncated list |
| `stage-6-enabling-tool-loss.md` | dropped notices may carry a tool |
| `stage-7-dedup.md` | id collision and fan-out |
| `stage-8-evidence-settlement.md` | 365-day evidence |
| `findings-and-fixes.md` | ranked findings |
| `verification.md` | what was and was not verified |

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.

Enhancement pass: all three original findings re-derived from current source and confirmed; 0 corrected, 0 invalidated, 1 new Low finding (pre-cap `actionableNotices` count has no retained counterpart). Counts: 3 confirmed / 0 corrected / 0 invalidated / 1 new. Runtime not re-probed.
