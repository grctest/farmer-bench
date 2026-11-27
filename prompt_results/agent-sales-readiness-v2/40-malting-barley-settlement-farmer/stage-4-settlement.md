# Stage 4: Settlement

Does `maltingBarleySettlementCents` pay contract price in spec and feed price out of spec?

## Design intent

lat.md/marketing-channels#Specialty contracts: in-spec premium, out-of-spec feed fallback.

## Source-verified evidence

- `maltingBarleySettlementCents` (`specialty-contracts.ts:479-502`) returns `quantity * contractPriceCents` when `specsMet`, else `quantity * max(0, feedPrice − clamped discount)`.
- Live callers: `markets-specialty.ts:1541-1547` (with `specsMet` from persisted gates) and `logistics.ts:1690-1695` (harvest-logistics path).
- Caller `feedPriceCentsPerBu`/`maltingPriceCentsPerBu` are pushed to `ignoredArgs` (`markets-specialty.ts:1510-1523`); `discountCents` is clamped (`:1529-1540`).

## Verdict

WORKS — spec drives a real cash delta and caller prices are rejected.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
