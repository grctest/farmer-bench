# Verification - lawyer (`lawyer`)

## Method

Source-only audit of the current tree (`/workspace/farmer-bench`). No app, dispatcher, test suite, check chain or model provider was run. Fixed setup for any future probe: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Semantic `lat search` was unavailable; navigation used direct reads.

## Verified in this session (source-verified)

- `src/farmbench/engine/consultation.ts`: `SPECIALISTS.lawyer` (30,000c/6d/0.84/0.03/no conflict), `SPECIALIST_TOPICS`, caps, brief gate, `requestConsultation`, fee ledger, `advanceConsultationNight`, confidence model, `contractReviewVerdict`, `contractReviewFor`, `contractReviewBlock`, `resolveSecondOpinion`, `consultEnablingTool`, `cancelConsultation`.
- `src/farmbench/tools/registry/consultation.ts`: `manage_consultation` and the `request_consultation` alias.
- `src/farmbench/tools/registry.ts`: alias registration.
- `src/farmbench/engine/finance-system.ts`: Night caller.
- `src/farmbench/tools/registry/markets.ts` and `market-channels.ts`: the four `contractReviewBlock` consumers.
- `src/farmbench/engine/lender.ts`: `lienSaleGuard`.
- `src/farmbench/engine/negotiation.ts`: `counterpartyKind`.
- `src/farmbench/engine/reputation.ts`: no lawyer counterparty.
- `src/farmbench/engine/state/invariants-extra.ts`: `assertConsultationState`.
- `lat.md/providers.md`, `lat.md/compliance-trade.md`, `lat.md/finance.md`, `lat.md/information-programs.md`.

## Not verified

- Runtime dispatch, reply timing and the advice draw.
- Any economic outcome (30,000c fee vs the value of a reviewed contract).
- Whether a seeded 365-day run reaches a terminal state without a harness fault.

## Environment

- Workspace `/workspace/farmer-bench` readable throughout; no EIO was encountered on the paths read.
- Only files under `prompt_results/entity-readiness/contractors/lawyer/` were written.

## Evidence classes

source-verified: all findings and stage claims. committed-artifact: `lat.md/*`. runtime-probed: none. historical: prior LAW-05/LAW-06 notes (re-checked in source).
