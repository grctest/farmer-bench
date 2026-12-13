# Stage 5 - Single posting

Claim path: prevented-planting settlement, non-crop claim settlement and crop
indemnity settlement.

Design intent: [[lat.md/finance.md#Ledger]] - every posting balances;
[[lat.md/invariants.md#Foundation and extra]] - persisted markers and ledger
once keys must agree.

## Source verification

- [[src/farmbench/engine/ledger.ts#assertLedgerBalanced]] (ledger.ts:429-459)
  checks that total debits equal total credits and that every posting balances.
  It is a balance check only: a duplicated *balanced* posting would still pass
  it. Duplicate prevention therefore rests on the persisted markers below, not
  on this assertion.
- Prevented planting: `pp_paid:` marker plus in-pass set
  (insurance-engine.ts:694-726, :814-824).
- Non-crop: `noncrop_claim_settled:` marker checked before payout
  (registry/insurance.ts:1551-1568, key at non-crop-insurance.ts:378-401).
- Crop indemnity: `policy.settledYear` gates the day-365 settlement
  (finance/insurance-night.ts:145-154, :340-344), and each policy is written
  once.
- Every cash posting goes through
  [[src/farmbench/engine/ledger.ts#postLedgerEntry]] (ledger.ts:147-...), which
  rejects an unbalanced entry and an already-used `onceKey`, and refuses a
  closed period.

## State effect (source-derived)

Three filings for one event produce one scheduled item, one settlement and one
`cash`/`other_income` posting; the duplicates are dropped with
`PREVENTED_PLANTING_DUPLICATE` notices.

## Verdict

Effective. The marker guards, not `assertLedgerBalanced`, are what make it
single-posting. Runtime not re-probed.
