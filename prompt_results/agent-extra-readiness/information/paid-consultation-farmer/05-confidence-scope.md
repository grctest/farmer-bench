# Stage 5 — Confidence scope

**Question:** is the reply limited to the specialist's domain rather than omniscient across
the farm?

## Contract

`lat.md/information-programs.md#Professional consultations`: replies are "a bounded
suggestion and confidence rather than hidden truth"; `SPECIALISTS` publishes accuracy and
bias, and the doc calls out "per-specialist caps prevent free omniscience".

## Live call chain (source-verified)

- `SPECIALIST_TOPICS` (`src/farmbench/engine/consultation.ts`) closes the topic set per
  specialist: vet→health, agronomist→crop, nutritionist→nutrition, accountant→finance,
  lawyer→contract, union_rep→labour. `CONSULT_TOPICS` is a closed 6-value list.
- `requestConsultation` rejects unknown specialists (`UNKNOWN_SPECIALIST`), unknown topics
  (`VALIDATION_ERROR`), and topics outside the specialist's scope with
  `{field:'topic', reason:'topic outside specialist scope', specialistId, topic}`.
- Health/nutrition consults also require at least one herd (`state.livestock.length > 0`).
- `advanceConsultationNight` computes `confidence = clamp(skill - bias + noise, 0.3..1)`,
  where `skill = specialist.accuracy * briefQuality` (briefQuality 0.5..1), and the reply
  record carries only `confidence`, `suggestion` (closed vocabulary), `conflictNoted`,
  `contractReview` (closed 3-value verdict) and accountant deliverables. No farm-truth field
  is read into the reply; the draw is the isolated `consult.reliability` stream.

## Fixed-seed probe (`--seed 1`)

- Out-of-scope request: `manage_consultation action=request specialistId='vet'
  topic='finance'` → `VALIDATION_ERROR` (`data: {specialistId:'vet'}` — see F5 about the
  dropped reason). **Rejected**, so a specialist cannot be used outside its domain.
- Status roster published a single-element `topics` array per specialist, matching the six
  domains above.
- Resolved replies after 8 days: confidences
  `0.633` (vet), `0.504` (agronomist), `0.56` (nutritionist), `0.776` (accountant),
  `0.654` (lawyer), `0.637`/`0.681` (union rep) — all within `[0.3, 1]`.
- `conflictNoted: true` only on the two conflicted specialists (agronomist, nutritionist);
  their confident product/plan suggestions were converted to `seek_second_opinion`.
- Accountant reply is finance-scoped: `deliverable.kind = 'cash_flow_projection'`,
  `quality = 0.708`; `taxDeliverables` carry `tax_election:0:machinery` and
  `tax_filed:0:0:0:0`. The documentKey embeds the measured income/deduction numbers, but
  those are the accountant's own domain and derived from the farm ledger, not hidden
  cross-domain truth.

## Verdict

**Pass.** Domain scoping is enforced at request time and the reply payload is bounded to
confidence, a closed suggestion, conflict disclosure and in-domain deliverables. No
omniscient field survives on the record.

### Caveat

The scope rejection is enforced but its `reason` is stripped by the tool wrapper
(`tools/registry/consultation.ts` returns only `{specialistId}`), so the agent gets a
`VALIDATION_ERROR` without "topic outside specialist scope" or the allowed topics. Fix
together with F5 by returning `{...result.data, specialistId}`.
