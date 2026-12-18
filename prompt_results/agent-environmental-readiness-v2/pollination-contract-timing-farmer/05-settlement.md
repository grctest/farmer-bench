# Stage 5 - Settlement

Re-audit, source-verified; no runtime probe was run.

## What works

- `bees.ts#createApiarySystem` settles each accepted contract at Night on/after
  `endDay` in its own `yearIndex` (lines 1703-1711).
- Delivered colonies are contracted colonies that are alive, seamed to a field
  whose stand is not failed, pollination-sensitive and flowering, with
  `bloomOverlapDays > 0` (lines 1712-1736).
- `feeFactor = (1 - fallout.feeDockShare) * forageScale * coverage *
  settlementRiskFactor` (lines 1783-1787), with `coverage =
  min(1, fulfilled / requiredHives)`, bloom-spray fallout from persisted work
  orders, and a 25% booking share when nothing is delivered (lines 1800-1809).
- Cash legs are once-keyed: `pollinationSettlementOnceKey`, deposit and refund
  keys in `apiary-booking-fee.ts`; the deposit posted is read back from the
  ledger (`pollinationDepositPostedCents`).
- The invariant recomputes `settlementCents` from kind and `feeFactor`, and a
  bloom-spray breach can dock the fee.

## Gaps for an agent

- **Stale/arbitrary price terms.** `settlementRiskFactor` prices the offer-time
  label (always 0.85 for stand offers, since pre-bloom acceptance is the only
  possible one), and `forageScale` prices the weather on the end day only;
  neither is visible at acceptance (M3).
- **Recorded settlement vs cash.** Only `max(0, settlement - deposit)` is
  paid; the contract records the gross `settlementCents`, and the invariant
  trusts the persisted `feeFactor` (M12).
- **Coverage counts colonies, not effective hives** (M11).
- **Delivery gate can zero a real overlap** (H2).
- **Delivery is not tied to `contract.fieldId`** (M5).
- Fee terms are only partly itemised and the risk-mismatch note nearly always
  fires (L2).

## Verdict

**Exposed, reachable and settled**: cash really depends on delivery and bloom overlap, and the fallback is real. The pricing is the weak part, not the wiring.
