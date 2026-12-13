# Stage 7 - Probe

Sell an in-spec and an out-of-spec lot under `--seed 1`; compare the cash delta.

Runtime status: **not re-probed.** Batch rules forbid running the app, dispatcher
probes and the test suite in this audit. This stage records the source-traced
expected outcome and the exact probe to run later.

## Source-traced expectations

### In-spec specialty lot
Setup: signed `malting_barley` contract with all documents filed, barley lot
with `lot.grade === 'malting'`, harvest report `proteinPct` in 9-12.5,
`germinationPct >= 95`, lot moisture ≤ 13.5, cumulative quality ≥ 0.75.

- `markets-specialty.ts:1468-1493` -> `claim.specsMet = true`, `specsMet = true`.
- `markets-specialty.ts:1555-1561` -> `maltingSettlementCents =
  quantity * (price + MALTING_PREMIUM_CENTS_PER_BU)`.
- Cash delta: `+maltingSettlementCents` (plus any certification premium) in the
  `cash` account (`markets-specialty.ts:1789-1822`).
- Receipt: `settlementCents` is `quantity * price` (commodity), not the posted
  figure - the mismatch in `04-settlement.md`.

### Out-of-spec specialty lot
Same contract, `proteinPct = 13` (or `germinationPct = 90`):

- `maltingContractClaimStatus` -> `specsMet = false` (`specialty-contracts.ts:483-495`).
- `maltingSettlementCents` pays `quantity * (price - MALTING_FEED_DISCOUNT_CENTS_PER_BU)`.
- Cash delta is lower than the in-spec run by
  `quantity * (MALTING_PREMIUM_CENTS_PER_BU + MALTING_FEED_DISCOUNT_CENTS_PER_BU)`.

### Elevator lot
`settle_elevator` on a malting-grade barley lot uses the simplified gate
(`logistics.ts:1806-1818`) without a contract, so it can pay the premium when the
specialty claim would fail.

## Probe not executed

No `--seed 1` session was run. A later probe should assert the cash deltas above
and the receipt/posting mismatch.
