# Findings and fixes - beekeeper pollination contract

Counts: Critical 0 - High 0 - Medium 4 - Low 3.
All findings are **source-verified**; none are runtime-probed. Runtime behaviour is **not re-probed**.

---

## BEE-01 (Medium) - The documented offer generator `bees.ts#pollinationOffers` does not exist

- **Evidence:** source-verified.
- **Location:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts:59-206` (module-private `pollinationOffers`); `src/farmbench/engine/bees.ts` (no such export).
- **Why:** the prompt and the design map cite the engine symbol `bees.ts#pollinationOffers`, but the generator lives privately in the tool layer. It is therefore not part of the published engine API, cannot be imported or unit-tested as documented, and any engine-side consumer cannot share it.
- **Fix:** move the generator into `src/farmbench/engine/bees.ts` and export it (or update the documentation to the actual owner). Keep the offer shape in one place.
- **Positive regression:** `bees.ts#pollinationOffers` exists and the tool uses it; the generated ids/windows match today's output.
- **Negative regression:** the tool still rejects invalid fields/crops and returns no offers when the catalog is absent.

## BEE-02 (Medium) - The quoted per-hive fee is an upper bound, and the fee posts in two legs

- **Evidence:** source-verified.
- **Location:** `registry-apiary-contracts.ts:158-166,461-500`; `src/farmbench/engine/bees.ts:1740-1800`.
- **Why:** acceptance posts only the 25% deposit; the remainder posts at Night as `settlement = fee * fulfilledColonies * feeFactor`, where `feeFactor` multiplies forage, coverage, fallout and settlement-risk factors (all <= 1). The prompt's "accepted contract posts one fee = feeCentsPerHive x hiveCount" holds only for full delivery at factor 1. `maxHives` also counts colonies rather than fee x hives at acceptance.
- **Fix:** either publish the deposit/remainder split and the discount factors in the accept payload (quotable range, not just the per-hive rate), or settle the quoted fee and apply the risk/coverage as separate line items.
- **Positive regression:** the accept payload states the deposit, the expected settlement range and the factors.
- **Negative regression:** full delivery at factor 1 still pays exactly fee x hives.

## BEE-03 (Medium) - A contract that delivers no colonies keeps the 25% deposit as income

- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/bees.ts:1780-1835`.
- **Why:** when `fulfilledColonies === 0`, `settlementKind` is `booking`, `settlementCents` equals the 25% deposit and `nightPayable` is 0. The acceptance posting (cash received, `custom_work` credited) is never reversed, so the farm keeps the deposit as revenue although no pollination was delivered. The contract is then marked settled.
- **Fix:** on a booking-only settlement, refund the deposit (or carry it as a liability to the next contract) instead of recognizing it as income; state the policy in the payload.
- **Positive regression:** a zero-delivery contract posts a refund or a carried deposit and zero revenue.
- **Negative regression:** a delivered contract still pays the risk/coverage-adjusted amount once.

## BEE-04 (Medium) - A next-year contract reserves the same colonies for the rest of the current year

- **Evidence:** source-verified.
- **Location:** `registry-apiary-contracts.ts:139-157,436-447`; `src/farmbench/engine/bees.ts:778-792`.
- **Why:** the accept-time reserved set is filtered by `offer.yearIndex`, so the same colony ids can be booked again for a later year, while `isColonyReservedForPollination` ignores year and window and blocks colony sale/disposal (and the apiary's on-farm contribution accounting) for any accepted contract. Two accepted contracts can name the same colonies and a next-year contract locks them immediately.
- **Fix:** reserve by colony across all accepted contracts (or persist a per-colony reservation window), and make `isColonyReservedForPollination` window-aware so a future contract does not block current-year use before its window.
- **Positive regression:** a colony cannot be named by two accepted contracts; a next-year contract does not block current-year sale/use outside its window.
- **Negative regression:** a colony inside an active contract window is still protected from disposal.

## BEE-05 (Low) - The offer generator does not re-cap capacity at `max_colonies`

- **Evidence:** source-verified.
- **Location:** `registry-apiary-contracts.ts:139-157`; `src/farmbench/tools/livestock/registry-livestock-bees.ts:285-289`.
- **Why:** `maxHives` is the count of living unreserved colonies; the 30 cap is enforced only when the apiary grows. A state with more than 30 colonies (legacy, repair or seam) would publish more than 30 hives.
- **Fix:** clamp `maxHives` to `rules.max_colonies` in the generator.
- **Positive regression:** offers never exceed 30 hives.
- **Negative regression:** a normal apiary's capacity is unchanged.

## BEE-06 (Low) - The prompt frames the farmer as buying pollination, but source pays the farmer

- **Evidence:** source-verified.
- **Location:** `registry-apiary-contracts.ts:466-560`; `src/farmbench/engine/bees.ts:1780-1910`.
- **Why:** the contract is `direction: 'rent-out'`; the deposit is cash received, and settlement credits `custom_work` income. The prompt's "buys colonies for a bloom window" and "the fee the farmer pays" describe the opposite direction.
- **Fix:** correct the documentation to the rent-out semantics (or implement the buy-pollination direction if that was intended).
- **Positive regression:** docs and payload agree that the farmer receives the pollination fee.
- **Negative regression:** the ledger direction remains balanced in either case.

## BEE-07 (Low) - The settlement risk string is a stage heuristic, and a mismatch is only noted

- **Evidence:** source-verified.
- **Location:** `registry-apiary-contracts.ts:108-135`; `src/farmbench/engine/bees.ts:1795-1835`.
- **Why:** the offer's risk string is chosen from the crop stage at offer time, not the actual bloom overlap; settlement prices it as offered and only records `riskMismatch` in a note when the delivery basis differs.
- **Fix:** derive the risk string from the persisted delivery basis at settlement, or refuse a mismatched settlement rather than pricing the stale label.
- **Positive regression:** the settled risk factor matches the recorded bloom evidence.
- **Negative regression:** a contract with no overlap still settles as booking-only.

---

## Shared notes

- The prior run's Critical accept/cancel cash gain is not reproduced in current source: acceptance and cancellation use symmetric once-keys, and the deposit is reversed on cancel (BEE-04 is now a reservation-scope issue, not a mint).
- The prior run's "25% advance neither reversed nor disclosed" is resolved: cancel reports `feePolicy`/`refundedCents` and posts the refund once.
- The prompt's caveat "risk strings do not price the fee" is only partly current: they do not change the quoted per-hive fee, but they do price the Night settlement (`POLLINATION_SETTLEMENT_RISK_FACTORS`).
