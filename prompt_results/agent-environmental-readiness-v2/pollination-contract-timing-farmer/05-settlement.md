# 05 — Settlement

Stage goal: `createApiarySystem` settles the contract at the end of the window and pays the
fee based on delivered flowering overlap.

## Settlement path (source-verified)

`createApiarySystem` (`src/farmbench/engine/bees.ts:1153`) runs every tick. On a Night tick
where `completedClock.day >= contract.endDay` and `completedClock.yearIndex === contract.yearIndex`
(and `status === 'accepted'`), the contract is settled to `status: 'settled'`
(`bees.ts:~1831–2020`):

1. `deliveredColonyIds` — a colony counts as delivered only when:
   - its seam field is set and belongs to a non-failed stand,
   - the stand's crop is pollination-sensitive and matches `contract.cropId` when present,
   - `(contract.bloomOverlapDays ?? 0) > 0`,
   - the colony is still live (`population > 0`, `healthPct > 0`).
2. `fulfilledColonies = deliveredColonyIds.length`; `settlementKind` is `'delivery'` when
   `fulfilledColonies > 0`, else `'booking'`.
3. `feeFactor = (1 - fallout.feeDockShare) * forageScale * coverage * settlementRiskFactor` where:
   - `forageScale` is the settlement forage index clamped to `[0.4, 1]`,
   - `coverage = min(1, fulfilledColonies / requiredHives)` (or 1 if no requirement),
   - `settlementRiskFactor = pollinationDeliveredRiskFactor({bloomOverlapDays, standFloweringDays})`,
   - `fallout` is `beekeeperFallout` for bloom-spray / coordination / adjacency.
4. `settlementCents = fulfilledColonies > 0 ? max(bookingCents, round(feeCentsPerHive * fulfilledColonies * feeFactor)) : bookingCents`.
5. The contract is written with `settlementKind`, `feeFactor`, `settlementRiskFactor`,
   `depositAppliedCents`, `pollinationDelivered`, `calibratedFeeBandCentsPerHive`,
   `calibratedFeeMidpointCentsPerHive`, `beekeeperFeeDockShare`, `deliveryBasis`, and a
   `settlementNote`.
6. For an `internal` service (`pollinationContractIsInternal`), `nightPayableCents = 0`; the
   settlement is recorded but no ledger entry posts. For `rent-out` contracts the remaining
   amount posts to income; for `rent-in` (buyer) contracts it posts to expense.
7. `assertApiaryContracts` (`state/invariants-livestock.ts:~790–850`) recomputes the expected
   settlement from the contract's persisted kind and fee factors and rejects a mismatched
   `settlementCents`.

## What works

- Settlement **does** fire on the contract's `endDay` Night and produces a real, persisted
  outcome (status flips to `settled`, `pollinationDelivered` is set).
- Probe (aligned, 1 acre, 1 hive): `settlementKind: 'delivery'`, `fulfilledColonies: 1`,
  `bloomOverlapDays: 15`, `feeFactor: 0.65`, `settlementCents: 4824`,
  `pollinationDelivered: true`.
- Probe (stand failed mid-window): `settlementKind: 'booking'`, `fulfilledColonies: 0`,
  `settlementCents: 1855`.
- `get_apiary_quality` / `ApiaryObservation` expose `settlementCents`, `feeFactor`,
  `pollinationDelivered`, `settlementRisk`, and `deliveryBasis`.

## What is broken or missing

- **No cash for internal contracts (Medium).** Every accepted contract binds a farm field, so
  `direction === 'internal'` and `nightPayableCents === 0`; the settlement is recorded but no
  cash moves. The paid `rent-out` leg (`pollinationRevenueCents`) is unreachable via tools.
- **Settlement fee is strongly discounted even when aligned.** `forageScale` defaults to the
  settlement forage index (probe: 0.65) and `coverage` divides by `requiredHives`, which for a
  40-acre pumpkin field is 40 hives. A 1-hive booking settles at the booking floor. The
  "full fee" is therefore only paid with full hive coverage and good forage; the published
  `feeCentsPerHive` is a ceiling, not the payout.
- **Booking-floor masking.** `settlementCents` is floored at `bookingCents`, so a low
  `feeFactor` delivery (probe: 0.01625 with 1 hive / 40 acres) is indistinguishable in cents
  from a no-delivery booking; only `settlementKind` distinguishes them.

## Fixes

- Allow the paid `rent-out` path (see 03) and post the income leg; or document the cash leg as
  unavailable and align the prompt/docs.
- Surface the `feeFactor` inputs (coverage, forage, spray) in the settlement note (partially
  present in `deliveryBasis`); ensure an agent can see that "delivered" still pays at the floor.
- If the intent is that aligned flowering "pays the full fee", normalize by `requiredHives`
  only when a requirement exists and report the shortfall explicitly.

## Evidence

- `source-verified`: `bees.ts#createApiarySystem` settlement block (lines ~1831–2020);
  `invariants-livestock.ts#assertApiaryContracts`.
- `runtime-probed`: aligned settlement 4,824 cents (delivery); failed-stand settlement 1,855 cents (booking).
