# Stage 5 - Default recording: does a default mutate standing durably?

**Intent (docs).** `lat.md/community-welfare.md#Counterparty reputation`: scores are "moved on
defaults by `recordDefaultReputation`". `lat.md/compliance-trade.md#Finance, certification and
program authority`: "Credit defaults persist a rating band and lender standing through
`recordLoanDefaultConsequences`."

## Implementation

`src/farmbench/engine/reputation.ts#recordDefaultReputation` (lines 262-274):

```ts
const hit = lostCents > 100_000 ? 30 : 25;
return adjustReputation(state, counterpartyId, -hit, 'forward contract defaulted');
```

`adjustReputation` (196-249) clamps the score to 0..100, increments `defaults` because the reason
contains `default`, stamps the clock and reason, and returns a new `FarmState.reputation` map. The
write is durable state guarded by `assertReputation` at the Night close.

Live callers (source-verified):

- `src/farmbench/engine/marketing-contracts.ts` line 1037 - buyer-default branch of
  `settleDueForwardContracts`.
- `src/farmbench/engine/marketing-contracts.ts` line 1407 - seller-shortfall branch of the same
  function.
- `src/farmbench/engine/credit.ts#recordLoanDefaultConsequences` (667-677) - loan default.

There is no agent tool that calls it directly; the agent's contract and credit actions cause it.

## Does a default blacklist the buyer?

Not by itself. One hit takes 50 to 20-25 (`watch`); a second takes it to 0, which is the
`blacklisted` band (`reputationBand`, score < 15). The *persisted* blacklist
(`extendedSystems.marketSalePaths.blacklistedBuyers`) is written only by the buyer-default branch
of `settleDueForwardContracts` (`marketing-contracts.ts` lines 979-983), not by
`recordDefaultReputation`.

## Write-key defect (probe, `seed 1`)

`recordDefaultReputation(next, contract.buyer, ...)` writes the literal buyer id, while every read
folds aliases through `src/farmbench/engine/buyer-standing.ts#standingKeyForBuyer` (62-79:
`spot_elevator` and `elevator-staff` -> `elevator`).

Deferred-pay probe after delivery shortfall and payment settlement:

```
spotElevatorReputation: { score: 0, defaults: 2, lastReason: 'forward contract defaulted' }
elevatorReputation:     { score: 50, defaults: 0, lastReason: 'no history' }
```

The default counter and score are persisted, but under a key the live standing/pricing read does
not consult - so the recorded hit is invisible to the buyer whose terms it is supposed to move
(finding F3). `counterpartyStanding` has the same split (`spot_elevator: 20` written directly,
while `getBuyerStanding('spot_elevator')` reads `elevator`).

## Verdict

**Partial.** Defaults durably mutate the graph and the defaults counter, but the write key
bypasses the single standing authority, and the blacklist is produced by a different branch than
the doc implies.
