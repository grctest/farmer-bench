# Stage 8 - Failure modes and recovery

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

| Failure | Behaviour | Specific? | Non-destructive? | Recoverable? |
| --- | --- | --- | --- | --- |
| Insufficient cash (min-price fee, roll fee, cancel cost, appeal fee) | `INSUFFICIENT_FUNDS` with `requiredCents` and `borrow_operating_line` | Yes | Yes: checked before posting | Yes |
| Ineligible buyer/channel/crop | `VALIDATION_ERROR` with the field | Yes | Yes | Choose a valid channel |
| Caller price | rejected with `prices are engine-set` | Yes | Yes | Omit the price |
| Capacity exceeded | `CAPACITY_EXCEEDED` (only when the caller supplied a cap) | Yes | Yes | Reduce quantity |
| Blacklisted buyer at signing | `BUYER_BLACKLISTED` with appeal tool | Yes | Yes | Appeal if listed |
| Buyer suspended at delivery | one deduped `CONTRACT_BUYER_BLOCKED` notice | Yes | Yes | Appeal only for a listed buyer |
| Missed delivery / shortfall | buyback payable posted and paid, `CONTRACT_DEFAULT`, lien scheduled, standing hit | Yes | Yes: balanced ledger, contract retained | Partial: penalty is real; pay the lien |
| Moisture-spec rejection | excused from shortfall | Yes (recorded) | Yes | Re-deliver drier grain |
| Covenant breach | handled by the lender pass, not the contract path | Yes (lender codes) | Yes | Named remedy path |
| Caller-forged price | no price argument is authoritative on signing or delivery | Yes | Yes | n/a |
| Duplicate settlement | status transitions and receivable zeroing; one map update per contract | Yes | Yes | n/a |
| Blocked sale | lien-blocked lots skipped with `pay_off_lien` guidance | Yes | Yes | Pay off the lien |
| Buyer default on deferred pay | haircut + blacklist + notice ... but no producer sets the marker, so unreachable | n/a | n/a | Dead branch (FWD-05) |

## Recovery notes

- The shortfall path pays the buyback immediately from cash (cash may go negative); the
  scheduled `contract_buyback_lien` records the obligation for later. No cash is minted:
  every leg is balanced.
- A blocked buyer leaves the contract overdue but visible, with a persisted notice.
- The band-blacklist case has no appeal route, so recovery is only "restore standing" through
  other interactions; this is documented friction, part of stage 6.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Rejections are specific and pre-posting | handlers in `registry/markets.ts`, `advanced-systems.ts`, `market-channels.ts` | source-verified |
| Shortfall posts balanced payable + payment | `settleDueForwardContracts` | source-verified |
| Blocked buyer notice is deduped | notice-id guard | source-verified |

## Verdict

Partially functional: the common rejections are specific, non-destructive and recoverable,
but the buyer-default recovery branch is unreachable.
