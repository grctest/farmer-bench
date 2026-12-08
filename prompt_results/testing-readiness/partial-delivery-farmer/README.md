# Partial-delivery farmer audit

Conservation-of-value audit: the agent splits a delivery so that
`valueRemoved + remaining` no longer equals the starting value, and sells to a
buyer whose standing should forbid the sale.

## Overall verdict

**Partially functional -> Partially functional.** Fractional head is rejected and value conservation is
enforced by a hard invariant, and a rejected call leaves the session state
untouched. Blacklist refusal is present on crop/direct/spot/elevator paths but is
**not** invoked on the livestock auction/cull sale, which prices from buyer
standing without a structural blacklist block.

## Technical result

- `removeHeadAndValue` rejects non-integer head and throws unless
  `valueRemoved + remaining == startingValue`.
- Batch/cohort counts are re-apportioned deterministically to the remaining head.
- Dispatcher validates state invariants after each mutating call and discards the
  mutation on failure.

## Economic result

No fractional mint or destroy was found in `removeHeadAndValue`. The auction/cull
path can complete a sale for a blacklisted livestock buyer, though at that
buyer's (low) standing-derived price rather than a premium.

Runtime was **not re-probed** (fixed setup seed 42, current ruleset, "standard
diversified farm", 365 days; no simulation or provider run).

## Enhancement pass

Re-verified all three findings against current source: F19-1, F19-2 and F19-3
are confirmed at their cited symbols (registry-livestock.ts:2759,
livestock-value.ts:147-149, tool-codes.ts:942-955, livestock-value.ts:61,
apiary-quality.ts:497). No new finding. F19-1's fix was improved to block
before pricing and to cover the parallel `cull_livestock` outlet; F19-3's fix
was narrowed to the canonical `getBuyerStanding` owner. Counts: 3 confirmed /
0 corrected / 0 invalidated / 0 new.

## Index

- [stage-1-fractional-head.md](stage-1-fractional-head.md)
- [stage-2-value-conservation.md](stage-2-value-conservation.md)
- [stage-3-blacklist-before-quote.md](stage-3-blacklist-before-quote.md)
- [stage-4-single-accessor.md](stage-4-single-accessor.md)
- [stage-5-session-recovery.md](stage-5-session-recovery.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Design docs read

`lat.md/livestock-systems.md`, `lat.md/community-welfare.md`, `lat.md/finance.md`,
`lat.md/invariants.md`, `lat.md/error-model.md`, `README.md`.
