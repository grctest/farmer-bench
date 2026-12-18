# Stage 4 - Terms effect: do better scores buy better contract terms?

**Intent (docs).** `lat.md/community-welfare.md#Counterparty reputation` and
`lat.md/finance.md#Final finance parity pass` describe `reputationTermsMultiplier` as a real factor on
credit, contract and settlement terms, and `lat.md/marketing-channels.md#Forward contracts and
collections` describes the shortfall-penalty and fee-band terms.

## The multiplier

`reputationTermsMultiplier(score)` (`src/farmbench/engine/reputation.ts`, lines 109-111) is
`round((0.9 + clamp(score)/500) * 1000) / 1000`: 0.9 at 0, exactly 1.0 at 50 and 1.1 at 100.

## Live consumers (source-verified)

| Consumer | File / symbol | What it changes |
|---|---|---|
| Buyer standing readout | `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` (line 206) | `termsMultiplier` published in observation/logistics readouts |
| Forward shortfall penalty | `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (lines 1335-1341) | `15 c/bu * (2 - terms)`: 13.5 at score 100 vs 16.5 at 0 on the buyback the farm pays |
| Elevator settlement price | `src/farmbench/tools/registry/logistics.ts` (lines 1811-1814) -> `src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement` (1307-1318) | multiplies the settled unit price by 0.9..1.1 |
| Processor pickup lag | `src/farmbench/tools/registry/markets.ts` (`send_to_processing`, lines 1437-1440) | settlement lag `round(14 / terms)` days: ~15.6 days at 0 vs ~12.7 at 100 |
| Vet advice confidence | `src/farmbench/engine/consultation.ts#advanceConsultationNight` (lines 601-603, 622-631) | scales the confidence of the vet's paid reply |
| Loan pricing | `src/farmbench/engine/credit.ts#lenderStandingTermFactor` (902-905) consumed by `src/farmbench/engine/finance/lending-night.ts` (77-85) and `src/farmbench/engine/finance.ts#issueTermLoan` (458-467) | spread factor `2 - terms`: 1.1 at score 0 vs 0.9 at 100 |

The forward-contract terms effect is the cleanest one: the penalty is posted to `marketing` via
`payOrAccrue` and can land in `accounts_payable`, so a better score changes actual cash/liability,
not a label.

## Gaps

- **Signing terms are not reputation-scaled.** `signForwardContract`
  (`src/farmbench/engine/marketing-contracts.ts`, lines 411-699) never reads standing: the forward
  offer is `spot * 1.045` for every buyer, basis and floor are clamped to published bands, and the
  min-price fee is fixed. Reputation only prices the *delivery* settlement.
- **The "locked" forward price is not locked.** At delivery `settleDueForwardContracts` multiplies
  `contract.priceCentsPerUnit` by `standing.priceMultiplier` (lines 1153-1160). A signed price
  moves +/-5% with standing at delivery - an intentional comment, but it makes a forward a
  standing float rather than a price lock (finding F11).
- **Elevator settlement applies both multipliers.** `settledLotPriceCents` already applies
  `priceMultiplier` (logistics line 1788), and lines 1811-1814 then apply `termsMultiplier` to the
  same price: +15.5% at score 100 (1.05 x 1.1) versus +5% on `sell_spot`. The once-per-ticket guard
  in `buildSettlementTicket` (`src/farmbench/engine/elevator.ts`, lines 966-976) only stops a
  multiplier and a pre-adjusted price being passed *together*; it cannot see the earlier
  application. Finding F10.
- **Doc overstatement.** `lat.md/community-welfare.md` line 45 says processor standing "prices
  `send_to_processing` payouts with the same resolver used by other buyers". The resolver is used
  for the pickup lag above, not for the payout price (finding F12).

## Verdict

**Works with caveats.** Better scores measurably improve several real terms (penalty, lag,
interest, settlement price), but not contract-signing terms, and the elevator applies reputation
with twice the intensity of the spot outlet.
