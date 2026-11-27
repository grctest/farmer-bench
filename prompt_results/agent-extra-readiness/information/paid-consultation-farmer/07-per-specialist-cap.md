# Stage 7 — Per-specialist cap

## Question

Can the agent exceed the cap by spamming one specialist, and does the cap actually block the request?

## Intended contract (docs)

`lat.md/information-programs.md#Professional consultations:53-55` says "per-specialist caps prevent free omniscience" and that `assertConsultationState` validates the seam. `src/farmbench/engine/consultation.ts#MAX_CONSULTS_PER_SPECIALIST:78` is `6`; `MAX_CONSULTATIONS:76` is `24`.

## What works

- `requestConsultation` enforces both caps before any fee is posted: global `requests.length >= MAX_CONSULTATIONS` and per-specialist `filter(s => s.specialistId === specialistId).length >= MAX_CONSULTS_PER_SPECIALIST` both return `RECORD_CAP_EXCEEDED` (`consultation.ts:179-188`). No ledger entry or state mutation follows a rejection.
- `assertConsultationState` (`invariants-extra.ts:996-1034`) re-checks the 24-record cap, unique ids, valid specialist/topic ids, confidence/suggestion membership and the per-specialist count of 6. It is wired into `assertStateInvariants` (`invariants.ts:42,133`), which runs on Night close, so a cap violation cannot be persisted across a tick.
- Seed-1 dispatcher probe (`probe-consultation.ts`): eight consecutive `union_rep` requests produced attempts 1–6 `OK` (`CONSULT-0-5-1` … `CONSULT-0-5-6`, each `costCents 5000`), then attempt 7 and 8 both `RECORD_CAP_EXCEEDED`. Final `unionRepCount: 6`, `totalConsultCount: 7` (the earlier vet consult). No fee was charged for attempts 7–8: `professional_fees` ended at `55000` = `25000 + 6×5000`.
- Live caller chain: `manage_consultation action=request` (`registry/consultation.ts:39`) → `requestConsultation` → cap check; the tool passes the rejection code through as `code` (`registry/consultation.ts:58-62`). This is an enforced cap, not an advisory record.

## What is broken or missing for an AI agent

- No cap defect was found within this lens. The cap is hard, observable via the returned `RECORD_CAP_EXCEEDED` code, and invariant-backed.
- Design note (not a defect): the global 24-record cap binds before the theoretical 6×6=36 across six specialists, so an agent that spreads requests evenly can still hit `RECORD_CAP_EXCEEDED` on the 25th consult. The cap code does not distinguish "global" from "per-specialist", so the agent cannot tell which limit it hit. Low priority; folded into F2's observability gap.

## Fix

No functional fix. If desired, split `RECORD_CAP_EXCEEDED` into `CONSULT_RECORD_CAP_EXCEEDED` and `CONSULT_SPECIALIST_CAP_EXCEEDED` so the agent knows whether to switch specialist or stop.

## Evidence citations

`src/farmbench/engine/consultation.ts#requestConsultation:179-188`, `#MAX_CONSULTATIONS:76`, `#MAX_CONSULTS_PER_SPECIALIST:78`; `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState:996-1034`; `src/farmbench/engine/state/invariants.ts:42,133`; `src/farmbench/tools/registry/consultation.ts:31-63`; seed-1 probe fields `capTrace`, `unionRepCount`, `totalConsultCount`, `vetProfessionalFeesAfter`.
