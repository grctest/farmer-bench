# Stage 7 — Service quality and gates

**Stage verdict: Not functional** (`LAW-01`, High).

The accuracy/bias draw is computed correctly, but a low roll cannot degrade any contract/dispute/negotiation outcome because no such gate reads the lawyer's advice.

## Public tool / action and exact schema

- `manage_consultation action=status` exposes `suggestion` and `confidence` (`tools/registry/consultation.ts:76-78`); no contract-review tool consumes them.

## Registration / availability predicate

Single M/A/E registration. No enabling-tool relationship from `manage_consultation` to a contract/lien gate exists in `installRegisteredToolNames` (`registry.ts:444`) beyond the text `enablingTool` in `field-work-resistance.ts:149`, which is agronomist/crop only.

## Handler / engine mutation

- `advanceConsultationNight` (`consultation.ts:282-345`): `draw = uniform(seed,'consult.reliability',clock.day,'reply:'+id,0)`; `skill = 0.84 * briefQuality`; `confidence = clamp(0.3,1,skill - 0.03 + (draw-0.5)*0.2)`; `suggestion = confidence < 0.6 || conflict ? 'seek_second_opinion' : CONSULT_SUGGESTIONS[floor(draw*5)]` (`300-322`).
- A short brief lowers `briefQuality` to 0.5 → `skill = 0.42`, `skill - bias ≈ 0.39`, so a low draw yields `confidence < 0.6` and `seek_second_opinion`. The draw therefore **does** vary a stored/displayed field — but only that field.

## The gates the prompt expects (all source-verified as unwired to lawyer)

- `COUNTERPARTY` (`engine/reputation.ts:18-28`) — no lawyer key; reputation bands (`trusted/good/neutral/watch/blacklisted`, `reputation.ts:43-58`) never read consultations.
- `counterpartyKind` (`engine/negotiation.ts:224`) — set from `profile.counterparty_kind`, not advice; negotiation accept/refuse uses seeded reservation prices (`negotiation.ts:303-357`), never a consult.
- `lienSaleGuard` (`engine/lender.ts:562-570`) — takes program applications + collateral id; `pledgedSaleAllowed` (`580-592`) keys on pledge/lien release, not advice. Even the pledge writer (`tools/registry/finance-credit.ts:585`, `engine/finance.ts:665`) feeds program applications, not consultations.
- Sole advice consumer (`tools/registry/field-work-resistance.ts:127-154`) filters `topic==='crop' && specialistId==='agronomist'` — a lawyer record cannot match.

## Scheduler / Night caller

`finance-system.ts:139`. No Night pass updates contract/counterparty/lien state from a reply.

## Persisted state and invariants

`suggestion`/`confidence` belong to `ConsultationRecord` (`consultation.ts:133-135`) and are validated only for enum/range (`invariants-extra.ts:1031-1036`).

## Observation / alert

Advice is observable via `status`/`consultationAlerts`; no outcome-change notice follows.

## Ledger / NAV settlement

No settlement beyond the booking debit.

## Exact source symbols

| Symbol | File:line |
|---|---|
| confidence/suggestion computation | `src/farmbench/engine/consultation.ts:300-322` |
| `CONSULT_SUGGESTIONS` | `src/farmbench/engine/consultation.ts:111-117` |
| `COUNTERPARTY` / `reputationBand` | `src/farmbench/engine/reputation.ts:18-28` / `43-58` |
| `counterpartyKind` | `src/farmbench/engine/negotiation.ts:224` |
| `lienSaleGuard` / `pledgedSaleAllowed` | `src/farmbench/engine/lender.ts:562-570` / `580-592` |
| agronomist-only consumer | `src/farmbench/tools/registry/field-work-resistance.ts:127-154` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Exposed | Advice fields in status schema | Pass | source-verified |
| Reachable | Draw runs at Night | Pass | source-verified |
| Executed | Draw applied, stored | Pass | source-verified |
| **Effective** | Low roll degrades a real contract/lien/counterparty outcome | **Fail** | **source-verified** |
| Observable | Confidence/suggestion visible | Pass | source-verified |
| Settled | No downstream value settlement | Fail | source-verified |
| Repeatable | Deterministic stream | Pass | source-verified |

## Regression scenarios

- **Positive (fix):** force a low `draw` and assert a persisted `contractReviewGrade`/`lienBlock` changes and a sale gate refuses; force a high draw and assert it allows.
- **Negative (current):** run both a low and a high draw; assert the only differing persisted values are `consultations.requests[i].confidence/suggestion` and a notice — all other state hashes match.

Runtime: **not re-probed**. See `LAW-01` in `findings-and-fixes.md`.
