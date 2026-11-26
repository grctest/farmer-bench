# Stage 2 — What it actually does versus what it only records

**Stage verdict: Not functional** (`LAW-01`, High).

The lawyer consultation changes **no** contract, dispute or negotiation outcome. It appends a `ConsultationRecord`, debits the fee, and emits a `confidence`/`suggestion`. No production gate consumes a `contract`-topic reply.

## Public tool / action and exact schema

- `manage_consultation action=request` with `specialistId=lawyer, topic=contract, brief=<≥12 chars>` (`src/farmbench/tools/registry/consultation.ts:31-63`).
- `manage_consultation action=status` returns the persisted requests including `suggestion`, `confidence`, `conflictOfInterest` (`.../registry/consultation.ts:64-83`).

## Registration / availability predicate

Same single, always-available M/A/E registration as stage 1 (`registry.ts:130,432-441,498-517`).

## Handler / engine mutation

- `requestConsultation` (`engine/consultation.ts:183-275`) writes one `ConsultationRecord` (id 233-245) and a single ledger posting (246-262).
- `advanceConsultationNight` (`engine/consultation.ts:282-345`) writes `confidence` and `suggestion` onto the record and a `CONSULT_REPLY_READY` notice. **These two fields are the entire mutable output of a lawyer engagement.**

## Scheduler / Night caller

Only `finance-system.ts:139` resolves replies. No contract/dispute/negotiation Night pass reads the result.

## Persisted state and invariants

`extendedSystems.consultations.requests` (`engine/consultation.ts:138-148`); validated by `assertConsultationState` (`invariants-extra.ts:1006-1044`).

## Observation / alert

`status` and `consultationAlerts` (`observe-views.ts:2147`) disclose the advice but never an outcome it changed.

## Ledger / NAV settlement

30,000¢ debit at booking only; no downstream value settlement exists (stage 10).

## The missing consumer (source-verified)

The **only** production consumer of a consultation `suggestion`/`confidence` in the entire tree is `src/farmbench/tools/registry/field-work-resistance.ts:127-154`, and it filters to `request.topic === 'crop' && request.specialistId === 'agronomist'` (lines 130-132). A `lawyer`/`contract` record can never match. Exhaustive search of `consultationsFor`, `.suggestion`, `.confidence`, `extendedSystems?.consultations` across `src/farmbench` found no other reader that changes state:
- `COUNTERPARTY` (`engine/reputation.ts:18-28`) and `reputationBand` (`51-58`) never read consultations.
- `counterpartyKind` (`engine/negotiation.ts:224`, `state/advanced-systems-state.ts:70`) is derived from `profile.counterparty_kind` (catalog), not advice.
- `lienSaleGuard` (`engine/lender.ts:562-570`) takes program applications and a collateral id, not advice; it is a no-op absent a pledge (`lender.ts:559-560` comment).
- No `dispute` state or outcome exists anywhere in `src/farmbench` (search for `dispute`/`contract review` returns only spray/marketing/act-of-god mechanics).
- `commands.ts:134-143` and `tools/registry/letters.ts:44-53` call `requestConsultation` only for `union_rep`/`labour`, never lawyer.

A low draw therefore changes only a displayed string; it cannot degrade a contract term, release a lien, or move a buyer term.

## Exact source symbols

| Symbol | File:line |
|---|---|
| `requestConsultation` (record write) | `src/farmbench/engine/consultation.ts:183-275` (`233-245`) |
| `advanceConsultationNight` (advice write) | `src/farmbench/engine/consultation.ts:282-345` |
| Sole advice consumer (agronomist/crop only) | `src/farmbench/tools/registry/field-work-resistance.ts:127-154` |
| `COUNTERPARTY` | `src/farmbench/engine/reputation.ts:18-28` |
| `counterpartyKind` (catalog-derived) | `src/farmbench/engine/negotiation.ts:224` |
| `lienSaleGuard` | `src/farmbench/engine/lender.ts:562-570` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Exposed | Request tool admits lawyer + contract topic | Pass | source-verified |
| Reachable | No hidden gate on booking | Pass | source-verified |
| Executed | Handler writes record and advice | Pass | source-verified |
| **Effective** | **Advice changes a contract/dispute/negotiation outcome** | **Fail** | **source-verified** |
| Observable | Advice shown via status/alerts | Pass | source-verified |
| Settled | Fee debited | Pass | source-verified |
| Repeatable | Deterministic draw | Pass | source-verified |

## Regression scenarios

- **Positive (fix):** a `contract` consult with suggestion `seek_second_opinion` sets a `contractReviewGate` field consumed by `lienSaleGuard`/counterparty classification; a low draw blocks or downgrades a term.
- **Negative (current):** file a `lawyer`/`contract` request, wait 6 nights, then verify no field outside `extendedSystems.consultations` and the fee ledger posting changed — proving record-only behavior.

Runtime: **not re-probed**. See `LAW-01` in `findings-and-fixes.md`.
