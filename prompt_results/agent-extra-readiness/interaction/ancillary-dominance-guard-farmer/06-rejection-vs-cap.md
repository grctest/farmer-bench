# Stage 6 — Rejection vs cap

**Question.** Is a genuine rejection distinguishable from a cap? Is a cap ever
misclassified as a rejection that increments a strike?

## Source evidence (source-verified)

`record_ancillary_income` (`src/farmbench/tools/registry/finance.ts`):

- Domain rejections are explicit codes: `LICENCE_REQUIRED` (2842–2853),
  `NO_OFFER` (2859–2879), `NO_WORK_EVIDENCE` (2887–2896), `CAPACITY_EXCEEDED`
  (2902–2910), `UNKNOWN_NEIGHBOUR` (2922–2938), `ALREADY_SETTLED`
  (2968–2986).
- Cap branches return `OK`: zero-headroom branch 3056–3077; normal ledger
  branch 3213–3233. Both carry `dominanceTripped`, `dominanceBlocked`,
  `cappedCents`, `phaseCapCents`, `remainingPhaseCapCents`,
  `remainingSeasonCapCents`.

`acceptCustomJob` (`src/farmbench/engine/custom-job-market.ts`): refusals are
`NO_OFFER`, `LICENCE_REQUIRED`, `UNKNOWN_NEIGHBOUR`, `CAPACITY_EXCEEDED`
(~350–387, confirmed via `quoteCustomJob`/`publishedCustomJobOffer`); capped
settlements return `OK` (458–543).

Classification: `src/farmbench/tools/registry-types.ts#toolStatusForCode` maps
a code to `ok`/`queued`/`partial`/`rejected`/`error`; canonical codes are in
`src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`. `OK` is an accepted
status.

## What works

- A cap is **never** a rejection code on either live path. Rejections and caps
  are cleanly separated by code, and the cap result data explicitly reports the
  clipping (`cappedCents`, `dominanceTripped`, `dominanceBlocked`).
- The suspected seam in the prompt ("a call clipped by the ancillary cap may be
  classified as rejected") is **not present** in this checkout.

## What is broken / missing for an AI agent

- `NO_OFFER` (the most likely first rejection when the agent has not posted an
  offer) lacks an `enablingTool`, so the agent must infer `post_custom_offer`
  from observation (`customHire.enablingTool`) or from the tool description.
- `CAP_REACHED` as a named success code does not exist; the agent must parse
  `data.cappedCents` / `dominanceBlocked` to tell a clipped call from a full one.

## How to fix

Add `enablingTool: 'post_custom_offer'` to `NO_OFFER`; add a success-classified
`CAP_REACHED` code so cap state is available at the status seam, not only in
unstructured `data`.

**Runtime note.** Not re-probed; static symbol/caller chain only.
