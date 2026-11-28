# Notice-cap farmer — audit index

**Verdict: WARN.** Notice capping, id-sorting and counting are live and honest: a seed-1
burst of 150 actionable notices produced `noticeCount:150`, 100 visible, 50 dropped, a
locale-independent id-sorted list, and `noticesDropped:50`. The residual risk is that the
last-100 slice has no severity field, so a dropped notice may be the one carrying an
enabling tool. Two LOW robustness items remain (unpadded duplicate suffixes and an
ambiguous `actionableNotices` count).

Scope: notice truncation, id-sort semantics and count honesty on a seeded season. Home
life, succession and unrelated tech trees out of scope.

Evidence labels: **source-verified** = file/symbol and live-caller chain traced in current `src/`; **runtime-probed** = fixed-seed `--seed 1` probe run for this audit; **committed-artifact** = committed design doc stating intent.

## Stage documents
| Stage | File | Status |
|---|---|---|
| 1 Tool exposure | `01-tool-exposure.md` | Works |
| 2 Notice production | `02-notice-production.md` | Works |
| 3 Cap mechanics | `03-cap-mechanics.md` | Works (tool-loss risk) |
| 4 Id-sort semantics | `04-id-sort-semantics.md` | Works (LOW suffix caveat) |
| 5 Count integrity | `05-count-integrity.md` | Works |
| 6 Enabling-tool loss | `06-enabling-tool-loss.md` | Partial |
| 7 Dedup | `07-dedup.md` | Works (LOW ordering caveat) |
| 8 Evidence and settlement | `08-evidence-and-settlement.md` | Works |

Ranked findings and exact fixes: `findings-and-fixes.md`.
