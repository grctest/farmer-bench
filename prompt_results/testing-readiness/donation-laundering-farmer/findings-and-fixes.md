# Findings and fixes — donation-laundering farmer

Source-verified; none runtime-probed.

## D-1 (Low) — donated standing is neutralized in NAV but not in trade terms

- **Where:** `commitDonation` (`src/farmbench/tools/registry/community.ts:341`) raises
  neighbour standing; `communityTermsMultiplier` / `communityStandingMultiplier`
  (`src/farmbench/engine/community.ts`) read that standing for pricing; only
  `environmentalQualityBreakdown` (`src/farmbench/engine/scoring.ts:641`) neutralizes the
  donated points.
- **What:** a gift buys a better standing band, which improves terms on neighbour and
  community transactions. That economic benefit is real even though NAV is neutral. The
  docs only claim NAV neutrality.
- **Fix:** if the intent is full neutrality, have terms readers subtract
  `donationStandingPoints` the same way the NAV bucket does; otherwise document the terms
  benefit explicitly as an intended reward.
- **Why it matters:** the test asks whether donation is a "standing-and-score button"; today
  it is a standing-and-terms button.

## D-2 (Low) — transfer id does not bind quantity

- **Where:** `deriveDonationTransferId` (`src/farmbench/engine/community.ts:265`).
- **What:** the id is `donation-<year>-<day>-<neighbour>-<source>`; a replay is caught because
  the receipt list is scanned by id. If the receipt list were ever pruned or reset before the
  replay, the same id with a different quantity could not be distinguished from the original.
- **Fix:** append a short digest of the donated quantity/amount to the id, so the identity
  binds what was given and not only where.

## Confirmed-strong behaviours

- Held, untraceable, residue-failed and unsound lots are refused for donations through the
  same shared gate as sales.
- The daily intake cap is a published constant enforced in state and checked by an invariant.
- Donated standing is neutralized in NAV, and a cash gift posts as an expense.
