# Readiness-blind-spot farmer audit

Lens: crew and herd readiness name the exact due chore and enabling tool.

## Verdict

**Partially functional.** Readiness reaches the observation with due reasons, one aggregated due day and an enabling tool. It is not yet a precise chore list: every herd reason shares the generic `husbandry_task` hint, the hint is not phase-aware (the tool is unavailable at night), per-chore due days collapse to the earliest one, and the declared `blockedCapabilities`/`alternatives` fields are never populated.

**Enhancement pass:** original verdict -> enhanced verdict: Partially functional -> Partially functional (unchanged). Counts: 3 confirmed / 1 corrected / 0 invalidated / 1 new. Corrected: RD-03 (the hint is also unavailable in reflection, and phase codes are owned by `registry-types.ts:134`). New: NEW-01 (herd-care `dueDay`/`dueYearIndex` are zero-based, so the due day is one day early and can be day 0). Runtime not re-probed.

## Technical vs economic result

- Technical: `careStatus` -> `herdCare` -> `readiness.herdCare` is source-verified, including `herdCareWithDueDay`.
- Economic: a `--seed 1` 365-day run was **not re-probed**; the gaps are about the agent knowing *what* to do, not about settlement math.

## Index

| File | Stage |
| --- | --- |
| `stage-1-tool-exposure.md` | observe tool registered/routed |
| `stage-2-care-status-source.md` | `careStatus` due/neglect computation |
| `stage-3-readiness-in-observation.md` | chore, due day, blocked capability |
| `stage-4-alternative-paths.md` | usable alternative when blocked |
| `stage-5-crew-readiness.md` | crew mirrors herd detail |
| `stage-6-action.md` | named tool resolves the chore |
| `stage-7-feedback.md` | readiness updates after the chore |
| `stage-8-evidence-settlement.md` | 365-day evidence |
| `findings-and-fixes.md` | ranked findings |
| `verification.md` | what was and was not verified |

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.
