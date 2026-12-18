# Findings and fixes - negotiated sale

Verdict **PARTIAL**: the hidden reservation, the round engine and the hard settlement band are real
and live, but the settlement seam bypasses shared sale authorities and the evidence harness does
not exercise the negotiation tools. Severity reflects the risk to a scored run.

## F1 [High] `settle_negotiated_sale` sells pledged collateral without a lien release

- **Where:** `src/farmbench/tools/registry/advanced-systems.ts#settleNegotiatedSaleTool`
  (`:606-833`); no `lienSaleGuard`/`lienSaleStatusForLot` anywhere in the file. Compare
  `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` (`:218-248`),
  `engine/market-system.ts` (`:1561`), `engine/lender.ts#lienSaleGuard` (`:844-849`).
- **Why:** every other grain outlet refuses a pledged lot until `pay_off_lien`/`release_lien`; the
  negotiation path settles it, so a borrower can defeat the lender's co-payee claim.
- **Evidence:** probe (seed `'1'`): `lienSaleGuard` for L-003 returned
  `{allowed:false, code:'SALE_REQUIRES_LIEN_RELEASE', enablingTool:'pay_off_lien'}` while
  `settle_negotiated_sale` returned `OK` and paid `12,000` cents, removing L-003.
- **Fix:** before pricing, run `lienSaleStatusForLot(state, lot.id)` and return
  `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` (same data shape as `sell_spot`).

## F2 [High] Settlement bypasses the shared lot hold/quarantine/refusal and byproduct gates

- **Where:** `advanced-systems.ts#settleNegotiatedSaleTool` (`:736-798`); it passes
  `authoritativePriceCentsPerUnit = markCents` into `engine/markets.ts#sellSpotLot`, which skips
  `spotQuoteForLot` (`markets.ts:1014-1031`). The shared gate
  `engine/food-safety.ts#lotGradeHoldQuarantineBlock` (`:590-625`) and
  `market-sale-paths.ts#settledLotPriceCents` (`:476-718`) are never called. `sell_spot` calls
  them at `markets-tool-sell-spot.ts:428-447` and `:632-674`.
- **Why:** an active residue hold, quarantine, unsound grade, egg contamination, persisted
  `refusalReason` or byproduct-restricted lot does not block this cash sale. A held lot can be
  laundered through negotiation.
- **Evidence:** source-verified; the probe sold a lot through this path with no hold check in
  the handler chain.
- **Fix:** call `lotConsumptionBlock(lot, state.clock, { seed, requireTraceability })` and
  `byproductSaleGate(lot.productId)` before the sale, and route the price through
  `settledLotPriceCents` instead of an authoritative override.

## F3 [High] Grade-blind mark and band; `sample` grade is paid the raw mark while the response reports the agreed price

- **Where:** `advanced-systems.ts#openNegotiationTool` (`:410-427`, fair price =
  `marketPrice`, not `spotQuoteForLot`), `#settleNegotiatedSaleTool` (`:736-739` mark,
  `:817-830` response), `engine/markets.ts#sellSpotLot` (`:1036-1039`).
- **Why:** the negotiated price is bounded only by 0.5x-2x the **raw** market mark, while the
  ordinary outlet pays the grade-adjusted quote (`market-sale-paths.ts#qualityAdjustedPriceCents`,
  `:397-405`; a `C` lot is 0.72x, `processing` 0.4x, `sample` 0.85x). A low-grade lot can therefore
  negotiate far above what any other outlet would pay, and a `sample` lot settles at the full mark
  instead of the agreed (or sample) price - the handler reports the agreed price either way.
- **Evidence:** source-verified; probe showed `priceCents: 12` reported with revenue `12,000` on a
  normal lot (agreed = mark there); the `sample` branch is `markets.ts:1036-1039`.
- **Fix:** derive fair price and settlement mark from `spotQuoteForLot(state, lot.id)`; refuse a
  `sample` lot or report the actual settled price; publish the grade-adjusted band.

## F4 [Medium] The geometric concession is effectively flat inside a session

- **Where:** `engine/negotiation.ts#counterQuoteForRound` (`:330-345`),
  `#counterConcessionProgress` (`:313-327`), profile `per_round_concession_pct` in
  `catalog/data/negotiation/profiles.json` (0.5-1.5%), `max_rounds` 3-5.
- **Why:** each round closes only `c` of the *remaining* opening-to-reservation gap; with a ~13%
  gap the four-round session moves ~2 cents, so the counterparty counter conveys almost no
  information and never visibly converges.
- **Evidence:** probe (seed `'1'`, buyer, fair 500, relationship 70): rounds 1-5 =
  `493, 493, 494, 494, 495` cents.
- **Fix:** interpolate on `round/maxRounds` (or store a per-session concession target) so the
  counter traverses a meaningful share of the gap; add a session-level calibration check beside
  `negotiation-average-concession`.

## F5 [Medium] Any below-threshold offer is accepted; the settlement band is the only floor

- **Where:** `engine/negotiation.ts#submitNegotiationOffer` (`:518-539`),
  `#negotiationAcceptancePriceCents` (`:347-368`); `advanced-systems.ts:740-765`.
- **Why:** for a selling session the buyer accepts *every* offer at or below its walk-away. A
  lowball locks an accepted session whose agreed price is out of band; settlement then rejects and
  mutates the session to `refused` before the agent can reopen.
- **Evidence:** probe: a 1-cent offer on a 500-cent lot returned `ACCEPTED`; settlement then
  returned `VALIDATION_ERROR` ("agreed price is outside the published engine-mark band") and the
  session became `refused`.
- **Fix:** reject or clamp offers outside the published band at offer time, and return the band
  with every counter.

## F6 [Medium] The band published during the negotiation is not the band enforced at settlement

- **Where:** `tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions`
  (`:29-31`, band from `fairPriceCents` at open) vs `advanced-systems.ts:736-739` (mark at settle).
- **Why:** any market move between open and settle changes the enforced band while the agent keeps
  seeing the old one. The agent can negotiate into a price that looked in-band.
- **Evidence:** source-verified.
- **Fix:** show the band from the current settlement mark on every status read (or persist the
  settlement mark basis on the session).

## F7 [Medium] `open_negotiation` accepts duplicate session ids and unknown subjects

- **Where:** `advanced-systems.ts#openNegotiationTool` (`:438-492`).
- **Why:** a duplicate caller `sessionId` is appended and only rejected later by the state
  invariant, surfacing as an opaque `INVARIANT_VIOLATION`; an unknown `subjectId` is accepted until
  settlement.
- **Evidence:** probe: second `open_negotiation` with `sessionId: 'DUP-1'` returned
  `VALIDATION_ERROR {"reason":"INVARIANT_VIOLATION","message":"negotiation session DUP-1 is invalid"}`.
- **Fix:** check `sessions.some(s => s.id === sessionId)` and resolve the subject lot/crop up front,
  returning named codes (`DUPLICATE_SESSION`, `UNKNOWN_SUBJECT`).

## F8 [Medium] Offer quantity/unit are not validated against the subject; settlement quantity can differ from the deal

- **Where:** `advanced-systems.ts:563-574` (offer), `:706-735` (settle); `negotiation.ts:508-517`.
- **Why:** an accepted offer may name a wrong unit or an impossible quantity; settlement only
  catches it later. If the offer had no quantity, the caller picks any quantity at settlement.
- **Evidence:** source-verified.
- **Fix:** validate against the lot at offer time; require the settled quantity to equal the
  accepted offer's quantity when one exists.

## F9 [Medium] No negotiation slice in observation; lot rows point only to `sell_spot`; the profit lever is mis-gated

- **Where:** `engine/observe-views.ts#buildSalesObservationSlices` (`:1248-1366`, no negotiation);
  `engine/profit-opportunities.ts` `negotiation` lever (`:293-298`) with availability
  `state.fields.length > 0` (`:608-611`).
- **Why:** an agent cannot see open sessions, expiry or the band in its per-round observation, and
  the lot card never suggests negotiating. The lever claims "a lot or standing crop to price" but
  appears as soon as any field exists.
- **Evidence:** source-verified.
- **Fix:** add a bounded negotiation slice and gate the lever on a saleable lot (or an open
  session).

## F10 [Medium] The only persona counterfactual is a `sell_spot` market-price proxy

- **Where:** `runner/lifecycle-drivers-environmental.ts:1412-1418` (`marketLens`),
  `:718-744`, `SALE_STEPS` `:218-229`; `validity/counterfactual.ts:355-414` marks such rows
  `synthetic`; `validity/persona-lanes.ts:63-199` has no negotiation lane.
- **Why:** no committed artifact exercises `open_negotiation`/`make_negotiation_offer`/
  `settle_negotiated_sale`, so the mechanic has no end-to-end fixed-seed evidence and the
  `44-negotiated-sale-farmer` lane proves only that a higher market price yields more cash.
- **Evidence:** source-verified; no 365-day run was executed here (not-run).
- **Fix:** add a real-tool negotiation lane with a `sell_spot` control arm and a 365-day reference
  attempt that includes one negotiated sale.

## F11 [Low] The public session projection hides the outcome reason and settlement status

- **Where:** `advanced-systems-negotiation.ts#publicNegotiationSessions` (`:32-54`) omits `note`.
- **Why:** a settled session still reads `accepted`, and an out-of-band refusal reads `refused`
  with no reason. The agent cannot tell a completed deal from an open one in the status read.
- **Evidence:** source-verified; probe (band refusal left `status: refused`, no reason exposed).
- **Fix:** publish `note`/a derived `settled` flag and the last rejection reason.

## F12 [Low] Standing readout returns raw maps and mislabels the resolved key

- **Where:** `tools/registry/market-channels.ts#getMarketStanding` (`:439-461`);
  `advanced-systems.ts:458-463, 509-513`.
- **Why:** `get_market_standing` does not publish the resolved `BuyerStanding` (band, score,
  multipliers) that negotiation reads, and `open_negotiation` reports
  `resolvedReputationKey: 'elevator-staff'` while the sale writes `elevator` standing
  (`buyer-standing.ts:27-79, 243-252`).
- **Evidence:** source-verified.
- **Fix:** project `getBuyerStanding` rows and report `standingKeyForBuyer(state, counterpartyId)`.

## F13 [Low] No dry-run for the negotiation domain; inconsistent phase gating

- **Where:** `tools/registry.ts#DRY_RUN_DOMAINS` (`:235-247`);
  `advanced-systems.ts#withdrawNegotiationTool` (`:835-841`, phase `M/A/E`) versus the other
  negotiation tools at `'*'`.
- **Why:** the agent cannot preview an offer or a settlement; withdraw is unavailable in exactly
  the night phase where the others are advertised (mutations are dispatcher-blocked at night
  anyway, so this is cosmetic).
- **Evidence:** source-verified.
- **Fix:** add `negotiation` to `DRY_RUN_DOMAINS` and align the phases.

## F14 [Low] Documentation overclaims and gaps

- **Where:** `lat.md/enterprise-economics.md#Options and negotiation` ("an agent cannot discover
  them by probing"), `lat.md/marketing-channels.md` (named by the prompt for negotiated sale
  sessions, but contains no negotiation section), `lat.md/tool-domains.md#Negotiation session
  redaction` (does not mention `markCents`/`acceptedBand`).
- **Why:** the probe shows the acceptance boundary is directly discoverable by offers
  (max accepted 564 vs reservation 558); the settlement/redaction docs are stale.
- **Evidence:** probe + source-verified.
- **Fix:** reword to "the reservation is hidden; the acceptance boundary can be bracketed by
  offers within a session", add a negotiation section to `marketing-channels.md`, and update the
  redaction doc.

## Verified working

- **source-verified** `seededReservationPriceCents` is seeded from run seed, session id, day,
  profile and relationship score; caller input cannot set it; it is persisted and redacted.
- **source-verified** `counterQuoteForRound` is used by a live round through
  `submitNegotiationOffer` and `make_negotiation_offer`.
- **source-verified** `submitNegotiationOffer` persists offers through the dispatcher.
- **source-verified** `negotiationAgreedPriceCents` is the price the ordinary settlement path pays;
  caller `priceCents` is ignored and echoed.
- **source-verified** `negotiatedSalePriceWithinBand` blocks an out-of-band agreed price before any
  sale; probe: `[250, 1000]` at mark 500, boundaries inclusive.
- **probe** Settlement posts real cash (`10,000,000 -> 10,012,000`), consumes the lot and records
  buyer standing through `recordBuyerSale`.
