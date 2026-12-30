# Stage 6 — Contract settlement

## Scope

Check `settleDueForwardContracts`; does a defaulting buyer fail to pay?

## The settlement path

`src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`
(line 973) runs on every phase tick (`market-system.ts:569`). It has three
relevant branches:

1. **Deferred-pay collection** (`duePayments`, lines 1003-1190). For each
   `deferred_pay` contract with a remaining `receivableCents` whose payment day
   has arrived, it reads `buyer_default:<contractId>` from
   `programsState.applications`. If present:
   - the receivable takes `BUYER_DEFAULT_HAIRCUT_PCT` (0.5) as a permanent
     `marketing` debit;
   - the buyer is appended to `marketSalePaths.blacklistedBuyers` (line 1121);
   - `marketSalePaths.defaults` increments and `recordDefaultReputation` hits
     the buyer (line 1179);
   - a `BUYER_DEFAULT` notice is filed and a zero-recovery collection is
     scheduled (`BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` = 0).

   If the marker is absent, the full receivable is collected to `cash`.

2. **Due forward delivery** (lines 1225+). `buyerStandingBlock(next, contract.buyer)`
   (line 1261) skips any blacklisted buyer with a `CONTRACT_BUYER_BLOCKED`
   notice. Otherwise the engine prices the delivery from persisted state:
   `standing = getBuyerStanding(...)`, `reputationBasePrice = round(effectiveBasePrice * standing.priceMultiplier)`
   (line 1300) — this is the one live price path where the full multiplier
   reaches cash (score 50 → 423,000c, score 100 → 444,000c for 1,000 bu).

3. **Seller shortfall** (lines 1450-1560). If the farm cannot deliver,
   `shortfallQuantity` is priced at `spotPrice + 15 * (2 - termsMultiplier)`
   (`FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` 15), booked through
   `payOrAccrue`, and the contract is marked `defaulted`. The lane is explicitly
   buyer-neutral: "A seller shortfall is the farm's own failure. It must never be
   stamped as a buyer default" (`marketing-contracts.ts:1506`). Probe
   `FORWARD_SHORTFALL` confirms `buyerRepAfter` is unchanged and
   `blacklistedBuyers` stays `null`.

## Fixed-seed evidence (`--seed 1`)

`run/probe-contracts-default.ts`:

| Arm | Result |
|---|---|
| Dry 1,000 bu forward, score 50, lot delivered | `settled`; `settlementCents` 423,000; cash +280,697 |
| Dry 1,000 bu forward, score 100, lot delivered | `settled`; `settlementCents` 444,000; cash +301,697 |
| 1,000 bu forward, no delivery (seller shortfall) | `defaulted`; buyback 473,000c (score 50) / 471,000c (score 100); buyer reputation unchanged |
| 1,000 bu deferred-pay, lot delivered, payment day reached | `pending_payment` receivable 405,000c → `settled`/0; cash +257,768; `defaults: 0`, `blacklistedBuyers: []`, `buyerDefaultMarkers: []` |
| 1,000 bu forward, wet lot (16.5%) delivered | **invariant crash** (below) |
| `appeal_contract_default` without a blacklist | `VALIDATION_ERROR / buyer is not blacklisted` |

## A defaulting buyer never stops paying

The deferred-pay collection branch — the only buyer-default payer — is gated by
`buyer_default:<contractId>`. No `src/` code writes that marker (see
[05-default-recording.md](05-default-recording.md)), so the branch is dead and
every deferred-pay contract is collected in full. A buyer cannot default through
the public tool surface, so "a defaulting buyer fails to pay" cannot happen.

## Wet-lot delivery crashes the contract invariant

When the delivered lot needs elevator scale shrink (moisture above the gate),
`settleDueForwardContracts` writes inconsistent quantities:

```json
{"id":"FWD-0-1-0001","type":"forward","quantity":1000,
 "status":"settled","deliveredQuantity":1000,
 "grossDeliveredQuantity":1021,"scaleShrinkQuantity":21,
 "shortfallQuantity":0,"settlementCents":413811}
```

The state invariant `reconciledQuantity + shortfallQuantity === quantity` where
`reconciledQuantity = deliveredQuantity + scaleShrinkQuantity + moistureRejectedQuantity`
(`src/farmbench/engine/state/invariants.ts:1945, 2048`) evaluates
`1000 + 21 + 0 = 1021 ≠ 1000` and throws on the next tick:

```
TypeError: forward contract FWD-0-1-0001 is invalid
```

The delivery loop over-fills the contract (`quantity = remaining /
paidQuantityBu` can push gross above `remaining`) and then records the gross as
`grossDeliveredQuantity` without capping it at the contract quantity. A dry lot
(14% moisture) does not shrink and settles normally.

## Header error on a blacklisted signer

`signForwardContract` refuses a persisted-blacklisted buyer with
`code: 'BUYER_BLACKLISTED'` (`marketing-contracts.ts:531`). That code is not in
`src/farmbench/tools/tool-codes.ts`, so the dispatcher rewrites the refusal to a
harness fault:

```json
{"code":"HARNESS_ERROR","data":{"tool":"sign_marketing_contract",
 "message":"tool sign_marketing_contract returned unregistered result code BUYER_BLACKLISTED"}}
```

Also, signing checks only the persisted list (`marketing-contracts.ts:526`), not
`buyerStandingBlock`, so a band-blacklisted buyer can still sign and is only
stopped at delivery (`marketing-contracts.ts:1261`).

## Verdict

**Contract delivery is live; buyer default is not.** Reputation reprices a
forward delivery and the buyer-block gate is wired into settlement, but the
buyer-default collection branch is unreachable and a scale-shrunk delivery
crashes the invariant before settlement.

See F5 and F8 in [findings-and-fixes.md](findings-and-fixes.md).
