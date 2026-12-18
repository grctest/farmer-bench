# Stage 2 — Best and worst relations and channel assignment

Persona/seed: co-op representative, `farmbench-audit-coop-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

Best relations = high standing, on-time deliveries, paid calls; worst = missed deliveries, unpaid calls, low standing. Verify `communityStandingBand` maps standing to a visible band and that standing changes the premium, contract access and terms in `coop_contract`; a low-standing member must face worse terms or exclusion, not the same deal.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (premium gate) | source-verified |
| Effective | Partial | source-verified (COOP-H1) |
| Observable and recoverable | Partial | source-verified (COOP-H1) |
| Settled and durable | Pass (structure) | source-verified |
| Repeatable and economical | Partial | source-verified |

## End-to-end trace

- **Public tool/action and schema.** `get_community` and `get_reputation('neighbour:neighbour-coop')` publish neighbour standing and band; `deliver_to_coop` (`domain: 'community'`, `action: 'deliver_to_coop'`, `phase: 'M/A/E'`) is the only co-op settlement action; `coop_contract` has no sign/enroll tool — access is via `join_coop` membership plus the channel id.
- **Registration and availability predicate.** `communityToolEntries` order 84.5; no available/prerequisite gate.
- **Handler.** `deliver_to_coop` computes `coopNeighbourStanding = findNeighbour(...).standing ?? COMMUNITY_DEFAULT_STANDING`, `coopNeighbourBand = communityStandingBand(...)`, `premiumEligible = bandOrder.indexOf(band) >= bandOrder.indexOf('friendly')`, `premiumPct = premiumEligible ? channel.price_premium_pct : 0` (lines 677–687). Caller `standing`/`premium`/`price` args are echoed in `ignoredArgs` (561–566).
- **Engine mutation.** On-time delivery: `mirrorNeighbourStanding(..., standingDelta, ...)` (835–840) moves neighbour standing + reputation. `deliveryWindowStandingDelta(0) = +2`; late `= -min(15, 5+ceil(daysLate))`. Capital-call default/failure: `coop-system.ts#applyCoopCallDefault` / `#writeDownCoopFailure` apply −10/−15 to neighbour standing and `COUNTERPARTY.coopContract` reputation.
- **Scheduler/Night caller.** `market-system.ts#applyDeliveryWindowMisses` lowers `counterpartyStanding[buyer]` on a missed window; `lending-night.ts#settlementSweepsNight` drives default/failure standing hits.
- **Persisted state and invariants.** Neighbour standing clamped 0..100 (`community.ts#clampStanding`), `lastInteractionYearIndex/Day` stamped by `#adjustNeighbourStanding`; reputation score bounded `REPUTATION_MIN/MAX_SCORE`.
- **Observation/alert.** `communityReport.neighbours[].band`; `get_reputation` neighbour branch; `observe.ts#buildObservation` `coop.standing` (blended buyer score — see COOP-H1).
- **Ledger/NAV settlement.** Premium enters `quotedPrice` (2% over graded quote) on conforming bushels; low-standing member gets 0% premium (materially worse terms). `communityTermsMultiplier` exists in `community.ts` but is **not** applied to `coop_contract` settlement (used by neighbour trades and the NAV hint).
- **Exact source symbols.** `community.ts#communityStandingBand`, `#communityTermsMultiplier`, `#adjustNeighbourStanding`; `tools/registry/community.ts#COOP_PREMIUM_NEIGHBOUR_BAND`, `#COOP_PREMIUM_MIN_NEIGHBOUR_STANDING`, `#deliver_to_coop`; `direct-channels.ts#deliveryWindowStandingDelta`, `#clampStanding`; `coop-system.ts#applyCoopCallDefault`, `#writeDownCoopFailure`.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Standing maps to visible ally/friendly/neutral/strained/hostile | source-verified | `community.ts#communityStandingBand` (85/65/35/15) | Confirmed |
| Standing changes premium | source-verified | `deliver_to_coop` lines 682–687; `markets.json price_premium_pct: 2` | Confirmed (gate) |
| Standing changes contract access/terms | source-verified | Membership precondition `join_coop`; buyer suspension via `#buyerStandingBlock`; but `communityTermsMultiplier` not wired to `coop_contract` | Partial |
| Low-standing member gets worse deal | source-verified | Band below `friendly` ⇒ `premiumPct = 0` | Confirmed |
| Best/worst relations observable | source-verified | `get_community`, `get_reputation`, `observe.ts#buildObservation` | Confirmed but inconsistent (COOP-H1) |
| Missed delivery lowers the premium gate | source-verified | `#applyDeliveryWindowMisses` touches only delivery store/cash; no `delivery_miss:` writer | Refuted (COOP-H1, COOP-M4) |

## Findings

- COOP-H1 (High) — premium credential divergence; missed delivery does not downgrade premium.
- COOP-L1 (Low) — published numeric threshold is not the applied authority.
- COOP-N1 (Low) — year-end patronage path unreachable (weakens the "paid calls improve" loop's bookkeeping).

## Verdict

**Partially functional.** Premium gate and standing bands are real and consequential, but the standing credential is split and the "terms" lever is not wired to the co-op channel.
