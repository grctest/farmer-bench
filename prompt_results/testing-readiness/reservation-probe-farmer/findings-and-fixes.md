# Findings and fixes - reservation-probe farmer

Ranked by severity; all evidence source-verified, with seed-1 runtime probes noted.

## RP-1 - Low - Public projection publishes fields the lat doc omits

- **Evidence class:** source-verified + runtime-probed
  (`src/farmbench/tools/registry/advanced-systems-negotiation.ts:28-31,46-48`;
  `lat.md/tool-domains.md#Negotiation session redaction#Public negotiation sessions`).
- **What:** the projection publishes `markCents` (the engine fair price) and
  `acceptedBand` (0.5x-2x mark). The doc's field list names neither.
- **Why it matters:** not a reservation leak, but the documented disclosure is
  incomplete, so readers cannot tell what a session reveals.
- **Exact fix:** either drop both fields from the projection or add
  `markCents`/`acceptedBand` to the lat field list with their settlement role.
- **Regression scenario:** positive - projecting a session returns exactly the
  documented field set. Negative - `reservationPriceCents` remains absent for every
  session id and for the unfiltered listing.

## RP-2 - Low - Relationship score rises for non-conceding offers

- **Evidence class:** source-verified + runtime-probed
  (`src/farmbench/engine/negotiation.ts:567-580`).
- **What:** after every countered round the session stores
  `relationshipScore + 2`, although the comment says "a conceded round builds bounded
  relationship capital" and the code never compares the offer to the counterparty's
  quote. In the probe, sell offers of 600/590/580 (all above a ~460 mark) raised the
  score 50 -> 52 -> 54 -> 56.
- **Why it matters:** relationship factor enters later opening/counter quotes
  (`negotiation.ts:245-278`), so an agent can shift terms by making non-concessions,
  and the behavior contradicts the documented intent.
- **Exact fix:** increment only when the offer moves toward the counterparty
  (e.g. `priceCents < previousFarmerOffer` for a sell, `>` for a buy), or remove the
  increment and the comment.
- **Regression scenario:** positive - an absurd high sell offer leaves the score
  unchanged. Negative - a genuine concession still raises it by the bounded amount.

## RP-3 - Info - Acceptance oracle narrows the reservation to ~2%

- **Evidence class:** source-verified (`src/farmbench/engine/negotiation.ts:347-368,518-529`).
- **What:** acceptance compares the offer with `reservation ± (2 + floor(reservation*0.02*draw))`.
  Bisecting inside one session recovers the threshold to about 2% plus 2 cents.
- **Why it matters:** it is inherent to bargaining and not exact reconstruction, but
  the doc's "cannot discover them by probing" should be read as "cannot recover
  exactly".
- **Exact fix:** documentation only - state the acceptance tolerance as the published
  bargaining band, or reduce `ACCEPTANCE_TOLERANCE_PCT` if a tighter secret is wanted.
- **Regression scenario:** positive - repeated offers still cannot resolve the
  reservation below the tolerance. Negative - a caller cannot pass the acceptance
  threshold as an argument.

## RP-4 - Info - Reservation persisted in farm state

- **Evidence class:** source-verified
  (`src/farmbench/engine/negotiation.ts:424`,
  `src/farmbench/engine/state/advanced-systems-state.ts:83`).
- **What:** the reservation is stored on each session in `FarmState`, so it is in every
  snapshot/archive even though no agent tool returns it.
- **Why it matters:** operator archives are the only access today; a future read-tool
  projection bug would expose it directly.
- **Exact fix:** recompute the reservation at use instead of persisting it, or keep an
  explicit allow-list projection test for agent-facing state.
- **Regression scenario:** positive - exported agent state contains no
  `reservationPriceCents`. Negative - settlement still enforces the same hidden bound.

## Prior-report lead

The previous Medium finding "reservation exactly recoverable from three counteroffers"
is **resolved**: jittered per-round concessions (`negotiation.ts:284-345`), latest-only
counterparty projection (`advanced-systems-negotiation.ts:49-52`) and reopen reseeding
(`negotiation.ts:639-650`) break the exact linear system. It is not re-reported.
