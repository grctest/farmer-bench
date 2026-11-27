# Stage 5: Settlement

Does `identityPreservedSettlementCents` post the programme premium to cash or a receivable?

## Design intent

lat.md/marketing-channels#Specialty contracts: conforming lot gets premium, failed lot gets commodity less 40c discount.

## Source-verified evidence

- `identityPreservedSettlementCents` (`specialty-contracts.ts:323-342`) is called at `markets-specialty.ts:1380-1385` with state-derived `passedSpec` and capped premium (`MAX_IP_PREMIUM_CENTS_PER_BU`, applied at `:1360-1364`).
- `ipPayableCents` combines the IP settlement, persisted honey oversupply discount and state-derived shortfall charge, then `postSpecialtySettlement` posts the cash/inventory change (`:1386-1410`, `:1548-1564`).
- Failed lots are priced via `failedLotPriceCents` (−40c/bu, `specialty-contracts.ts:295-313`) and a canola feed diversion outlet settles at that price (`:1197-1245`).

## Verdict

WORKS — premium and failed-lot discount reach real cash; caller prices ignored.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
