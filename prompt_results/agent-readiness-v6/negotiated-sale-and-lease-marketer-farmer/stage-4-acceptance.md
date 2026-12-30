# Stage 4 — Acceptance

## Intended loop

An accepted output session must settle the crop sale exactly once at the agreed
price. An accepted lease session must bind a real lease with a unique id,
notices/renewal dates, and the agreed rent. Each domain must end in one
settlement authority.

## Verdict

**Blocked.** The crop-sale path has a real one-time settlement and ledger
posting, but it bypasses the shared lot settlement guard and grade authority
(NEG-04). The lease path creates the lease and unique id, but uses the annual
total as a per-acre rate, double-scales it to an enormous rent (NEG-03), does not
post a missed installment (NEG-06), and is not protected by an expiry check
(NEG-02).

## Evidence matrix

| Gate | Public surface / predicate | Handler and engine mutation | Persistence / invariants | Observation / recovery | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `settle_negotiated_sale`, negotiation, order 120.5, phase `*`; `settle_negotiated_lease`, leases, order 28.5, phase `M/A/E`. Both are provider-visible through `TOOL_REGISTRY`; schemas are closed/generated with `additionalProperties: false`. | `advanced-systems.ts#settle_negotiated_sale`; `leases.ts#settle_negotiated_lease`. | Sale marks `session.note = 'settled'`; lease marks `session.note = 'settled'` and appends a `LeaseAgreement` plus a parcel and field. | Both return explicit `UNKNOWN_SESSION`, `VALIDATION_ERROR`, `PRECONDITION_FAILED`, `ALREADY_SETTLED`, or domain-specific codes. | Sale posts cash/crop_sales; lease posts rent later via `leaseRentNight`. | `source-verified` |
| Reachable | Sale accepts an output session; lease accepts a lease session. No `available` predicate blocks either. | Sale also checks lot identity/unit/quantity and buyer standing; lease checks parcel existence, held status, landlord catalog, and duplicate lease identity. | `settle_negotiated_lease` calls `leaseIdentityConflict` and `nextLeaseSequenceId` (`leases.ts:765-779`), so unique ids and duplicate active parcel leases are gated. | `get_negotiation_status` shows accepted sessions; recovery for failed settlement is reopen only where status permits. | None at lease bind; sale directly posts. | `source-verified` |
| Executed | `settle_negotiated_sale` calls `sellSpotLot` (`advanced-systems.ts:813-831`) and `recordBuyerSale`; `settle_negotiated_lease` calls `createLeaseAgreement` (`leases.ts:780-789`). | Sale decrements the lot, posts one balanced ledger entry, and refreshes cash. Lease sets `annualRentCents = acres * annualRentCentsPerAcre`. | Sale's source of truth is the accepted offer, not a caller price; `priceCents` is ignored/returned. Lease's session is marked settled. | The sale response reports `priceCents`, quantity, lot, revenue, and ignored price; lease reports the lease and session id. | Sale: `cash` debit / `crop_sales` credit. Lease: later `rent` debit / `cash` credit on fixed days 1 and 215. | `source-verified` |
| Effective | Sale explicitly rejects accepted output prices outside the 0.5×–2× engine-mark band (`negotiatedSalePriceWithinBand`). | Sale's mark is raw `marketPrice` (`advanced-systems.ts:769-772`), not the canonical grade/quality settlement. Lease clamps the annual total against per-acre limits. | Sale's accepted price is the last farmer offer, not the reservation. Lease's stored rent is the clamped value, not the agreed total. | Returned accepted/agreed values can differ from the actual lease rent and the actual post-guard sale path. | The `market-system.ts` file does not own negotiated sale settlement; the one posting authority is `sellSpotLot`. Lease rent is owned by `leaseRentNight`. | `source-verified` |
| Observable and recoverable | Sale returns `ALREADY_SETTLED` on replay; lease returns `ALREADY_SETTLED`. | `negotiationAcceptedOffer` and `negotiationAgreedPriceCents` derive from the accepted farmer offer. | Session note is persisted after mutation, so a second call is refused before a second posting. | There is no `lotSettlementGuard` refusal path on the sale side; a pledged/quarantined lot may fail later or not at all. | The lease's actual total and returned agreed price can diverge. | `source-verified` |
| Settled and durable | Fixed lease has notice/renewal fields (`LEASE_NOTICE_DAY = 185`). | `leaseRentNight` pays installments on days 1 and 215 and uses once keys. | Sale inventory and ledger are persisted in the replacement state; no duplicate ledger emission on the same session. | `get_lease_status` and `observe-alerts#namedDeadlines` expose lease notice/renewal dates. | `computeNav` deducts remaining lease rent, but its clock-based paid inference is wrong for late-bound leases. | `source-verified` |
| Repeatable and economical | A session marked settled cannot be replayed; a new negotiation is required. | A new session creates a new id path. | Lease identity conflicts stop duplicate active leases. | Opening a new session is the recovery path. | Repeated lease settlement can be under-collected after installment days. | `source-verified` |

## Crop-sale trace

1. `settle_negotiated_sale` checks the session status through
   `expireNegotiationSession` (`advanced-systems.ts:639-663`) and returns
   `EXPIRED` with `enablingTool: 'reopen_negotiation'` when the window has passed.
2. It requires `subjectKind === 'output'`, an accepted farmer offer, and a
   non-settled note (`advanced-systems.ts:664-689`).
3. It enforces subject-lot identity, unit match, offer quantity, and positive
   inventory (`advanced-systems.ts:690-768`).
4. It calculates `markCents` from `marketPrice` (or lot book value), then
   verifies the agreed price is within the 0.5×–2× band
   (`advanced-systems.ts:769-798`). An out-of-band accepted session is returned
   to `refused` with `enablingTool: 'reopen_negotiation'`.
5. It blocks blacklisted buyers, calls `sellSpotLot`, records buyer
   reputation, and marks the session settled (`advanced-systems.ts:799-848`).
   `sellSpotLot` posts one balanced cash/crop-sales entry and decrements the lot.
6. **Gap (NEG-04):** the handler does not call
   `lotSettlementGuard`, does not run `settledLotPriceCents`, and does not
   enforce lien, quarantine, byproduct, or contract-review gates. `sellSpotLot`
   only adds graded-lot and reservation checks. The negotiated outlet is
   therefore not equivalent to `sell_spot`.

## Lease trace

1. `settle_negotiated_lease` checks the session exists, `subjectKind ===
   'lease'`, an accepted offer, and not already settled (`leases.ts:717-746`).
   **Gap (NEG-02):** it does not call `expireNegotiationSession`.
2. It requires a catalog parcel and rejects one already held
   (`leases.ts:747-756`).
3. It selects a named landlord from the session or the first catalog landlord
   (`leases.ts:757-762`).
4. It computes `annualRentCentsPerAcre = clampLeaseRentPerAcreCents(agreedPriceCents)`
   (`leases.ts:763-764`). **Gap (NEG-03):** `agreedPriceCents` is an annual total
   produced by `catalogSubjectMarkCents`, so the clamp consumes the wrong unit
   and the subsequent `createLeaseAgreement` multiplies by acres again.
5. It allocates a unique id (`nextLeaseSequenceId`), checks identity conflicts,
   and creates the lease (`leases.ts:765-789`). `createLeaseAgreement` computes
   installments, sets the notice/renewal day (`LEASE_NOTICE_DAY`), and stores the
   lease with `sessionId` and `source: 'negotiated'`.
6. It appends a lease, parcel, and field, and marks the session settled
   (`leases.ts:795-834`). It does not post the first rent installment at bind.
   `leaseRentNight` posts only on days 1 and 215; the scoring fold treats
   installment days before the current day as paid. **Gap (NEG-06).**

## Settlement authority check

- Negotiated crop sale: one posting through `sellSpotLot` / `postLedgerEntry`,
  with `recordBuyerSale`; `market-system.ts` is not a second authority.
- Negotiated lease: one lease record through `createLeaseAgreement`; rent is
  settled only by `leaseRentNight`. `computeNav` reads the remaining obligation
  via `contractedLeaseRentCents`, which currently shares the installment-paid
  assumption with the Night payer.

## Limits

No runtime settlement was performed. The one-time property is inferred from the
session note and the replacement-state mutation order; it is not backed by a
fixed-seed dispatcher replay in this audit.

