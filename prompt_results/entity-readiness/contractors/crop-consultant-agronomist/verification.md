# Verification - crop consultant / agronomist

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/consultation.ts`: `SPECIALISTS.agronomist` (15,000c, 3 days, 0.86, 0.12, conflict true); shared caps, brief rules, staleness, second opinion and enabling-tool helpers.
- `src/farmbench/tools/registry/consultation.ts`: single `manage_consultation` entry.
- `lat.md/tool-catalog.md`: advisory, confidence-scored replies.

## Not verified

- Runtime dispatch and the exact advice-quality model.
- Any economic outcome (no probe).

## Enhancement pass

Re-verified source-only against the current tree (no runtime probe, no test
runner, no `lat` CLI). Fixed setup for any runtime claim: seed 42, current
ruleset, "standard diversified farm", 365 days; runtime not re-probed.

- **Re-verified:** `consultation.ts#SPECIALISTS` (35-84: agronomist 15,000c,
  3 days, 0.86, 0.12, conflict true), `#SPECIALIST_TOPICS` (158-167),
  `#MAX_CONSULTATIONS`/`#MAX_CONSULTS_PER_SPECIALIST`/`#MIN_BRIEF_CHARS`
  (95-103), `#requestConsultation` (306-515: topic gate, brief gate, caps,
  fee posting to `professional_fees`/`cash`), `#advanceConsultationNight`
  (527-722: lag, confidence, conflict force at 628-634, `CONSULT_REPLY_READY`
  at 690, standing deltas at 699-720), `#resolveSecondOpinion` (1007-1103),
  `#cancelConsultation` (1412-1529), `#consultationAlerts` (1308-1404);
  `tools/registry/consultation.ts` (schema 43-137, alias 30-32 and 379-396,
  actions 147-305); `observe-views.ts:96,3412`; `reputation.ts:18-42`.
- **Prior caveats:** AGR-05 resolved (`:628-634`); S-02 resolved
  (`:1499-1514` vs `:486-500`); S-03 resolved (`observe-views.ts:3412`);
  S-01 not reproduced as a defect (alias shares the schema; dispatch resolves
  via `registry.ts:696`).
- **New:** AGR-F01 - `secondId` is not admitted by the public schema, so the
  two-reply reconciliation branch (`:1031-1069`) is unreachable.
- **Could not verify:** runtime dispatch, the exact advice-quality model, and
  any economic outcome. No probe authorized.
- **Queries used:** `grep` for
  `SPECIALISTS|SPECIALIST_TOPICS|MAX_CONSULTATIONS|MAX_CONSULTS_PER_SPECIALIST|MIN_BRIEF_CHARS|briefQuality|seek_second_opinion|CONSULT_REPLY_READY|cancelConsultation|requestConsultation|advanceConsultationNight|conflict`,
  `grep` for `crop_consultant`, `grep` for `secondId|second_id|secondOpinion`,
  `grep` for `CONSULTATION_TOOL_ALIASES|consultationAliasToolEntries`, and
  direct reads of the cited ranges.
- **Evidence summary:** source-verified for every statement above;
  committed-artifact none; runtime-probed none; historical only for the
  prompt's implementation notes, re-checked rather than trusted.

