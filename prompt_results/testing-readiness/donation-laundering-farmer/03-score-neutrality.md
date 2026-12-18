# Stage 3 - Score neutrality and no double credit

Test question: does `environmentalQualityBreakdown` neutralise donated standing rather than credit it as profit, and do cash, receivables and NAV move only once per physical lot?

Verdict: **PASS**.

## Evidence matrix

| Claim | Source | Evidence class |
| --- | --- | --- |
| Donated standing is subtracted before pricing | `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` lines 629-653: `pricedStanding = max(0, standing - min(donatedPoints, standing))` | source-verified |
| Neutral standing point | `#NEUTRAL_STANDING_POINTS` (line 411), `#STANDING_CENTS_PER_POINT` (413) | source-verified |
| Bucket is signed and neutral when absent | optional fields; absent `foodBank` gives `donatedPoints = 0` | source-verified |
| Product gift leaves inventory only | handler 1482-1497 reduces quantity/value proportionally; `commitDonation` posts no cash | source-verified |
| Cash gift posts once to `charity` | handler 1574-1580 `applyCashLedger(... 'charity', 'debit')` | source-verified |
| One receipt per physical transfer | `commitDonation` writes the receipt and the standing mirror in the same state transition | source-verified |
| Invariant bounds the neutralizer | `invariants-community.ts#assertFoodBankIntake` receipt validation (100-124) | source-verified |
| Donation standing is mirrored into reputation | `commitDonation` 386-397 via `mirrorNeighbourStanding` | source-verified |

## Trace

Product gift of 200 bu from a lot worth 5,000c: inventory becomes `quantity - 200`, `valueCents - round(5000 x 200 / oldQuantity)`; no ledger entry; neighbour standing +8; `donationStandingPoints[N] += 8`; the NAV standing bucket for N is priced at `standing - 8`, so the gift changes NAV by exactly the negative of the removed inventory value plus zero standing credit. It cannot book a positive standing credit.

Cash gift of 50,000c: `charity` debited 50,000c, cash credited 50,000c, 2 intake units consumed, standing +4 (2 + round(50,000/25,000)), and the +4 is neutralised in the standing bucket. The expense is real; no NAV credit is added.

Replay: the second call is refused in stage 2, so there is no second standing mirror and no second inventory decrement for the same source id.

Edge: if complaints later push standing below the recorded donated points, the formula prices `standing - donatedPoints` and can go below the neutral baseline. That is deliberate ("complaint losses still price") and is not a donation profit.

## Why this is a pass

Every credit path that donation can touch (standing, reputation, inventory, cash) either moves once per receipt or is subtracted again in the NAV bucket. The invariant independently bounds the neutralizer and forbids duplicate receipts, so a persisted state cannot silently un-neutralize a gift.
