# Verification - veterinarian

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/consultation.ts`: `SPECIALISTS.vet` (25,000c, 2 days, 0.90, 0.04, no conflict), `MAX_CONSULTATIONS = 24`, `MAX_CONSULTS_PER_SPECIALIST = 6`, `MIN_BRIEF_CHARS = 12`, `STALE_ADVICE_DAYS = 90`, `CONSULT_TOPICS`/`SPECIALIST_TOPICS`, `requestConsultation` (306), `advanceConsultationNight` (527), `resolveSecondOpinion` (1007), `consultEnablingTool` (1112).
- `src/farmbench/tools/registry/consultation.ts`: single `manage_consultation` entry with alias `request_consultation`.
- `lat.md/information-programs.md`: consultation replies are advisory, confidence-scored suggestions, never hidden farm truth.

## Not verified

- Runtime dispatch and the exact advice-quality model.
- Any economic outcome (no probe).
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.

## Enhancement pass

Re-verified against the current tree on the enhancement pass, source-only. Runtime not re-probed (seed 42 / current ruleset / "standard diversified farm" / 365 days if a dispatcher probe is ever authorised).

What was re-verified:

- `SPECIALISTS.vet` profile, `SPECIALIST_TOPICS.vet = ['health']`, `isSpecialistId`, the 24/6 caps, the 12-char brief gate, the 90-day stale/duplicate window, reply scheduling through `advanceConsultationNight` and the `CONSULT_REPLY_READY` notice (`consultation.ts:36-43,90-107,158-167,306-515,527-722,683-694`).
- The single `manage_consultation` registry entry and the `request_consultation` alias (`tools/registry/consultation.ts:30-32,35-308,367-396`).
- Vet standing is persisted state: `COUNTERPARTY.vet` (`reputation.ts:18-30`), `adjustReputation` on booking/settlement/cancel (`consultation.ts:477-485,699-720,1490-1498`), and `vetConsultStanding` (`consultation.ts:1531-1538`).
- `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` exists and is wired as `call_vet` (`tools/livestock/registry-livestock-husbandry.ts:11,1573`); it enforces `VET_SCRIPT_REQUIRED`, refuses a healthy herd, posts the 8,000c base fee (also scaled by vet standing) and clears disease/quarantine with +10 health.

What was corrected:

- The fee is not fixed at 25,000c: `requestConsultation` multiplies it by `reputationServiceFeeMultiplier` from persisted vet standing (`consultation.ts:400-411`; neutral score 50 -> 1.0, `reputation.ts:127-129`).

What could not be settled from source:

- The economic value of a consult versus avoided herd loss (still needs a seeded run).

Grep/read queries used: `SPECIALISTS`, `reputationServiceFeeMultiplier`, `COUNTERPARTY.vet`, `resolveSecondOpinion`, `seek_second_opinion`, `perSpecialistUsed`, `callVetLivestock`, `call_vet`, `issue_vet_script`.

Evidence-class summary: source-verified for all claims above; committed-artifact for `lat.md/information-programs.md`; runtime-probed: none; historical: none relied on.
