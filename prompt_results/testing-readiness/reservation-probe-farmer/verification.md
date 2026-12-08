# Verification

## What verified

- The public projection is an allow-list that omits `reservationPriceCents`,
  `runSeed` and `fairPriceCents`
  (`src/farmbench/tools/registry/advanced-systems-negotiation.ts:20-41`).
- `open_negotiation` ignores caller `fairPriceCents`, `relationshipScore`,
  `bidSpreadFraction` and `reserve`, reporting them in `ignoredArgs`
  (`src/farmbench/tools/registry/advanced-systems.ts:411-425`).
- Reservation is seeded from state/catalog and persisted
  (`src/farmbench/engine/negotiation.ts:181-217`, `:305-328`).
- Settlement band is 0.5×–2× the engine mark (`negotiation.ts:116-127`),
  enforced before the sale posts (`advanced-systems.ts:625-636`).

## What did not verify / limits

- Not runtime-probed: no dispatcher probe authorized, no model provider
  invoked, `bun test`/check chain not run.
- The inference-channel finding is a source-arithmetic argument: the acceptance
  predicate is monotone and reopen preserves the threshold. It is not a live
  run.
- The convergence leak (F-34-3) is bounded by hidden opening noise; no exact
  inversion was constructed.

## Queries run

- `grep reservationPriceCents across src/farmbench/engine`
- `grep reopenNegotiationSession`, `grep openingCounterQuoteCents|counterQuoteForRound`
- `grep appeal/insurance...` (unrelated batch) and direct reads of
  `negotiation.ts`, `advanced-systems.ts`, `advanced-systems-negotiation.ts`,
  `tool-codes.ts`.

## Evidence summary

All evidence source-verified with file:line citations. Counts: Critical 0,
High 0, Medium 1, Low 2.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. Runtime not re-probed.

## Enhancement pass

Re-verified by direct reads against the current tree:

- Projection: `publicNegotiationSessions` `advanced-systems-negotiation.ts:8-42`
  (allow-list; `reservationPriceCents`, `runSeed`, `fairPriceCents` absent;
  `counterpartyId`/`Kind` at `:22-23`; offers filter `:36-39`).
- Reservation authority: `open_negotiation` `advanced-systems.ts:327`,
  `ignoredArgs` `:411-425`, fair-price derivation `:356-384`, standing
  `:400-410`; `createNegotiationSession` `negotiation.ts:280-336`
  (`seededReservationPriceCents` call `:305`, persisted reservation `:328`,
  kind from profile `:317`), `seededReservationPriceCents` `:181-217`.
- Band: `negotiatedSalePriceWithinBand` `negotiation.ts:116-127`, enforced at
  `advanced-systems.ts:625-636`.
- Inference: `submitNegotiationOffer` acceptance `negotiation.ts:421-424`;
  `reopenNegotiationSession` `:493-551` reuses reservation `:521-531` and
  returns it `:542`; `counterQuoteForRound` `:256-276` interpolates
  `opening + (reservation - opening) * progress`.
- Conflict posture: `counterpartyKind` `negotiation.ts:31-66`; persisted kind
  `:317`; invariant checks non-negative integer reservation
  `engine/state/invariants-advanced-systems.ts:476-477`.
- Reopen exposure: `tools/registry/leases.ts:697`.

Corrected: F-34-3 (Low -> Medium). Its stated reason - that the hidden
opening noise blocks exact recovery - does not hold: the opening is an unknown
that cancels across two counter quotes, and `progress` is a known function of
the profile's per-round concession. Exact recovery follows from the source
arithmetic (up to rounding), with or without reopening. No runtime inversion
was constructed.

Stale references: none material; all cited symbols exist at the cited
locations.

Not re-verified: live session behaviour (no dispatcher probe authorized), and
the exact numerical recovery under real rounding.

Queries used: `openingCounterQuoteCents`, `pedigreeInbreedingPct` (unrelated
batch), `mixedRulesetRejection` (unrelated batch), `reopenNegotiationSession`,
`insuranceAppealDecision` (unrelated batch), plus direct reads of
`negotiation.ts`, `advanced-systems.ts`, `advanced-systems-negotiation.ts`,
`leases.ts`, `invariants-advanced-systems.ts`, `tool-codes.ts`.

Evidence-class summary: all enhancement evidence is source-verified with
file:line (F-34-3 additionally source arithmetic). No runtime-probed evidence
was added. Runtime not re-probed.
