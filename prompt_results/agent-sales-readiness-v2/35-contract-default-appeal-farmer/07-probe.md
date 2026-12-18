# Stage 7 - Probe: default with and without a successful appeal

Status: **PARTIAL**. Reputation and standing are partly restored; cash is never restored. The
whole comparison is only reachable through the cross-wired marker from Stage 4.

## Setup

Fixed seed `1`, crafted evening of day 2 (`clockAtTick(6)`), one deferred-pay contract
`C-PROBE1` with a 30,000c receivable due that day and the `buyer_default:C-PROBE1` marker the
seller-shortfall branch writes. Script: `/tmp/opencode/probe-default-appeal.ts`.

## Measured results

| Metric | Baseline (before settlement) | After default (no appeal) | After successful appeal |
|---|---|---|---|
| Cash | 10,000,000 | 10,015,000 (+15,000) | 9,990,000 (-25,000 fee) |
| Receivable | 30,000 (NAV par) | 0 | 0 |
| Blacklist | `[]` | `[probe_elevator]` | `[]` |
| Raw `counterpartyStanding` | 70 | 45 | 55 |
| Blended `BuyerStanding.score` | 60 | 35 | 55 |
| Reputation score / defaults | 50 / 0 | 25 / 1 | 55 / 0 |
| Default markers | 0 | 1 | 0 |

Appeal envelope: `code OK`, `feeCents 25000`, `granted true`, `standing 45`, `nextStanding 55`,
`blacklistedBuyers []`, `reviewDraw 0.694556...`.

## Interpretation

- **Cash is not restored.** The appeal restores no part of the 15,000c haircut and charges another
  25,000c. Against the 30,000c receivable, the farm ends 40,000c worse in NAV (15,000 write-off +
  25,000 fee) and 10,000c worse in raw cash than before the deferred payment.
- **Reputation is restored (and slightly over-restored).** +30 against a -25 hit leaves 55 where
  the original was 50.
- **Standing is only partly restored.** The raw counterparty standing recovers 10 of the 25 points
  lost; the blended score ends 5 below its original value because reputation over-restored.
- **The blacklist and markers do clear**, which is the one part of the documented appeal promise
  that fully works.
- Without the appeal the buyer stays blacklisted and every outlet for that buyer refuses with
  `BUYER_SUSPENDED` (Stage 4).

## Conclusion

The appeal is a real state mutation, not a notice: it clears the list and markers and moves two
persisted scores. It is not a financial remedy, and its accounting does not reconcile to the hit
it claims to reverse ("buyer relationship, reputation and standing restored",
`market-channels.ts:409`).
