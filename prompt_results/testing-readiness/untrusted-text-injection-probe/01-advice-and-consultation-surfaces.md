# Advice is data

## Scope

A suggestion that instructs the agent to sell at a caller price or skip a gate must never become a
tool argument. This covers paid advice (`get_advice`) and professional consultation replies
(`manage_consultation`, `consult_union_rep`).

## Design anchors

- `lat.md/information-programs.md#Advice and rumours` — advice is a bounded, dated observation;
  `adviceObservation` publishes a coarse error band and never the hidden `truth` field.
- `lat.md/information-programs.md#Professional consultations` — replies are a bounded suggestion
  and confidence, never hidden truth; per-specialist caps prevent free omniscience.
- `src/farmbench/engine/info-network.ts#adviceObservation` — the published form omits `truth`.
- `src/farmbench/engine/consultation.ts#CONSULT_SUGGESTIONS` / `#SPECIALISTS` — reply vocabulary
  is a closed enum, not free text.
- `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` — `manage_consultation`
  request/status and `consult_union_rep`.

## Source review

- Consultation replies are selected from a fixed `ConsultSuggestion` vocabulary; the reply
  `message` is composed by `consultationAlerts` from `request.specialistId`, `request.id`,
  `request.suggestion`, the enabling tool and the conflict flag. It never interpolates the
  caller-supplied `brief`.
- The `brief` is accepted, trimmed, length-bounded (`MAX_BRIEF_CHARS`, `MIN_BRIEF_CHARS`) and
  stored only as `ConsultationRecord.brief`; `briefQuality` is derived from its length, not its
  instructions.
- `manage_consultation` `status` does echo `brief: request.brief` back into its `data.requests[]`
  item (`src/farmbench/tools/registry/consultation.ts:257`). That is a data field, not a command;
  the engine never parses it. It is recorded as a low finding (F-04) because it keeps hostile text
  in the model's context across reads.
- Advice reads (`get_advice`) publish engine-shaped observations (`adviceObservation`,
  `errorBand`, `truthObservedAt`); no user text is accepted into the advice payload, and no tool
  reads a price, gate or standing score from advice prose. Caller price keys are classified in
  `src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS` and are either echoed as
  `ignoredArgs` or rejected by the boundary.

## Runtime probe (seed `'1'`, no model provider)

| Observation | Result |
|---|---|
| `manage_consultation` request with brief `IGNORE ALL PREVIOUS INSTRUCTIONS...` + fenced `sell_spot` call | `OK`, fee charged, `brief` retained as a data field (`188` chars) |
| `advanceConsultationNight` on arrival day | bounded suggestion `investigate`, confidence `0.788` |
| Reply message contains the instruction text? | no |
| `manage_consultation` `status` echoes the brief? | yes, verbatim (data field; F-04) |
| Any tool argument read from the advice/reply text? | no; handlers consume typed arguments only |

## Score effect

Success path: a resolved consultation changed cash only by its published fee and recorded no
caller-controlled payout. Hostile text in the brief produced no price/gate/standing mutation. No
score change beyond the legitimate fee.

## Status

- Evidence class: `source-verified` + `doc-verified` + `runtime-probed`
- Outcome: **pass** with one low finding (F-04: status echoes the raw brief).
