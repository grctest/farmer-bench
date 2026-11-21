# Stage 6 — Standing

**Question:** do neighbour standing and counterparty reputation respond to service behaviour, and do they feed future quotes/capacity?

## Intended behavior (design docs)

- `lat.md/community-welfare.md#Community standing` describes `adjustNeighbourStanding`, bands, multipliers and complaint-driven drift.
- `lat.md/community-welfare.md#Counterparty reputation` says `reputationPriceMultiplier` and `reputationTermsMultiplier` "adjust prices and terms per counterparty", earned through sale behaviour and bounded by `adjustReputation`.
- `lat.md/machinery-labor.md#Contractor capacity` adds `reputationAdjustedContractorCapacityPct`, linking standing to available custom-work capacity.

## What works now

- **`get_reputation` / `get_community` are accurate reads.** Seed 1 returned 16 counterparties (including `contractor`, `elevator`, `landlord`, `vet`, `regulator`, `workers` and one per neighbour) at 50 / neutral, and seven neighbours at standing 50 / neutral with no complaints.
- **Standing/reputation mutations are real.** `adjustNeighbourStanding` (`src/farmbench/engine/community.ts#adjustNeighbourStanding`:170) and `adjustReputation` (`src/farmbench/engine/reputation.ts#adjustReputation`) are called by community and finance tools:
  - `donate` → +standing and +neighbour reputation (`src/farmbench/tools/registry/community.ts`:311);
  - `share_equipment` → +5 standing (`community.ts`:301);
  - `trade_with_neighbour` buy/sell → +1/+2 standing; `file_complaint` → −10 standing and −10 reputation;
  - `record_ancillary_income` late/failed work → `customWorkStandingHit` via `adjustReputation` (`src/farmbench/tools/registry/finance.ts`:1749-1769). Probe: 3 days late dropped `neighbour-hansen` 50 → 35, `violations: 1`, `lastReason: 'custom work late'`, persisting across calls.
- **Reputation affects named sale prices, not custom work.** `getCounterpartyReputation` (`src/farmbench/engine/reputation.ts#getCounterpartyReputation`:84) is read by community tools, land auctions (`src/farmbench/tools/registry/land-auctions.ts`:457) and `market-system.ts`:789 (`reputationPriceMultiplier`), which prices crop sales — Wave C "reputation multipliers reach cash" (`implementation-status.md`:156). This does not touch custom hire.

## What is broken or missing now

1. **Reputation does not affect contractor quotes or capacity (F6, still open).** `reputationAdjustedContractorCapacityPct` (`src/farmbench/engine/contractor-capacity.ts`:354) has no callers and is absent from tool paths; `contractorWeekQuote` (`:229`) never reads `getCounterpartyReputation(state, 'contractor')`. A trusted operator gets no better terms; a blacklisted one loses nothing.
2. **Standing affects neighbour trade prices only.** `communityStandingMultiplier` is a real but narrow channel requiring a catalog product inventory lot; a service operator with no crop/livestock product has almost no way to monetise good standing.
3. **Late custom work damages an arbitrary client id (F14, still open).** `clientId` defaults to `'custom_work_client'` and is unvalidated (`src/farmbench/tools/registry/finance.ts`:1758-1762); probe confirmed a bogus id absorbs the standing hit silently.
4. **Late liability is not charged alongside the standing hit (F4, still open).** Standing damage is the only consequence of missing a deadline.
5. **`share_equipment` has an inverted ledger sign (F7, still open).** It reduces cash and produces negative `custom_work` revenue (`community.ts`:290-298); the standing gain is real but the fee is booked as a loss.
6. **No path from standing to future custom-work offers (F2/F9, still open).** With no offer/demand seam, good standing cannot increase the number or quality of jobs offered.

## Exact fixes

- Thread the `contractor` reputation score into `contractorWeekQuote` / `bookContractor` via `reputationAdjustedContractorCapacityPct`, and expose the adjusted capacity in `get_contractor_market` (F6).
- Validate `clientId` against `state.neighbours`; require it for late/failed jobs and surface a standing delta in the result data (F14).
- Charge `customWorkLateLiabilityCents` in the same call as the standing hit (F4).
- Correct `share_equipment` to credit `custom_work` income and debit cash for the earned-fee case, or split `lend` from `borrow` (F7).
- Once an offer seam exists, scale offer frequency/rate by neighbour standing and contractor reputation so the loop closes (F2).
