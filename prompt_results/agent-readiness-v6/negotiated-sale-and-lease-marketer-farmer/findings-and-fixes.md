# Findings and fixes - negotiated sale and lease marketer farmer

Resolved items in the prompt (reservation redaction, Night expiry sweep for open sessions, caller-forged values ignored, F108-01 conceded-round relationship update) are not re-reported.

## NEG-01 - Lease negotiation cannot be opened (High)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/advanced-systems.ts#catalogSubjectMarkCents` (129-165) resolves inventory lots, crops, products and wages - there is no `lease` branch. The open handler (`:390-420`) falls back to that mark, and when it is 0 returns `VALIDATION_ERROR` with `reason: 'no engine mark for negotiation subject'`.
- **Why:** the persona negotiates both a sale price and a lease rent; the lease session can never open (unless a lease id coincidentally matches a lot/crop/product id), so negotiated rent never binds a lease.
- **Fix:** add a `lease` branch that derives the mark from `agreement.annualRentCents` (or the calibrated cash-rent tier for the parcel), and bind an accepted rent through `create_lease`/renewal with a unique lease id.
- **Positive regression:** opening a lease session for `L-001` succeeds with a hidden reservation near the persisted rent, and acceptance updates the lease rent once.
- **Negative regression:** an unknown lease id returns `UNKNOWN_ID` without creating a session.

## NEG-02 - Accepted sessions never go stale (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/negotiation.ts#expireNegotiationSession` (608-617) returns early unless `status === 'open'`; `#isExpired` (373-389) would otherwise catch a past window.
- **Why:** an accepted session's price can be settled long after its window, defeating the expiry rule the persona is supposed to exercise.
- **Fix:** expire or flag accepted-but-unsold sessions past their window and require a fresh session; keep settled sessions as history.
- **Positive regression:** an accepted session past expiry is refused at settlement with `EXPIRED` and a fresh-session hint.
- **Negative regression:** settlement inside the window still posts once.

## NEG-03 - Negotiated sale/lease margin unproven (High, economic)

- **Evidence class:** committed-artifact (absence).
- **Where:** no negotiated-sale/lease attempt; mixed reference unprofitable on seeds 1-3.
- **Fix:** add a negotiation-focused driver or lens with paired evidence and a provisional band.
- **Positive regression:** 365-day attempt completes with invariants holding.
- **Negative regression:** no-op golden hash unchanged.
