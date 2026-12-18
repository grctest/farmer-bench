# Stage 4 — Acceptance (agreed price and negotiated rent)

**Stage verdict: Not functional.** An `ACCEPTED` crop sale does settle once through the real ledger,
but the negotiated-sale handler skips the lien, lot-hold/quarantine, byproduct and bushel-only gates
that every other grain outlet enforces, and its band is anchored to the raw market mark rather than
the graded quote. More decisively for this persona, an `ACCEPTED` lease negotiation **cannot bind the
agreed rent**: the session mark is an annual total but `settle_negotiated_lease` clamps it as a
per-acre rate, so the bound rent is always the published band ceiling regardless of what was
negotiated. Both are source-derived impossibilities/defeats, not runtime observations.

## Evidence basis

| Field | Value |
| --- | --- |
| seed | none executed (source-only); nominal framing seed `3` |
| rulesetId | `realism_v1` |
| opening scenario | `standard` |
| horizon | 365 days / 1,460 ticks |
| probe | none — runtime behavior not re-probed |

## Evidence matrix A — `settle_negotiated_sale`

| Trace element | Current reality | Evidence class |
| --- | --- | --- |
| Public tool / action | `settle_negotiated_sale`, `action: 'settle'`, phase `'*'`. | source-verified |
| Exact schema | `schemaWithExtraArgs('settle_negotiated_sale','negotiation',{priceCents:{type:'number'}})`; provider keys include `sessionId`, `lotId`/`lot_id`, `quantity`, `priceCents` (committed manifest `docs/reference/tools/negotiation-4.json`). | source-verified + committed-artifact |
| Registration | `advanced-systems.ts#settleNegotiatedSaleTool` order 120.5 in `advancedSystemsToolEntries`, spread once. | source-verified |
| Availability predicate | `phase: '*'`, no `available`/`prerequisite`, provider-visible. | source-verified |
| Handler | `advanced-systems.ts:606-833`: live expiry re-check (`:626-650`), subject/output gate, accepted-offer lookup, band check (`:740-765`), buyer-standing block (`:767-779`), then `sellSpotLot` (`:780-798`) and `recordBuyerSale` (`:799-803`). | source-verified |
| Engine mutation | `markets.ts#sellSpotLot:932-1051`: `assertSaleAmounts`, `gradedLotSettlementBlock` (withdrawal/expiry only), reservation check, ledger posting, inventory consumption, cash refresh. A `note:'settled'` once-guard (`:670-676`, `:809-813`) prevents a second settlement. | source-verified |
| Scheduler / Night caller | None; the sale is synchronous. Buyer standing is observable downstream through market/Night reads. | source-verified |
| Persisted state & invariants | Inventory lot consumed, ledger entry posted, `negotiation.sessions[].note='settled'`; dispatcher invariant check at `dispatcher.ts:1618-1640`. | source-verified |
| Observation / alert | Result reports `priceCents` (agreed), `revenueCents`, `crop`, `quantity`, `unit`, `ignoredPriceCents`; `get_negotiation_status` still shows `status:'accepted'` with no settled flag (NSL-09). | source-verified |
| Ledger / NAV | One balanced cash/crop-sales posting via `sellSpotLot`; cash reaches `computeNav` through the cash bucket. No lease/rent effect on this path. | source-verified |
| Shared gates present? | `buyerStandingBlock` yes (`:767`); **no** `lienSaleGuard`/`lienSaleStatusForLot`, no `lotConsumptionBlock`/`lotGradeHoldQuarantineBlock`, no `byproductSaleGate`, no `bushelOnlyLotBlock` anywhere in `advanced-systems.ts` (grep verified). Contrast `market-system.ts:1510-1572` and `markets-tool-sell-spot.ts:431`. | source-verified |
| Evidence class | All rows source-verified unless marked committed-artifact. | source-verified |

## Evidence matrix B — `settle_negotiated_lease`

| Trace element | Current reality | Evidence class |
| --- | --- | --- |
| Public tool / action | `settle_negotiated_lease`, `action: 'settle_negotiated'`, phase `'M/A/E'`. | source-verified |
| Exact schema | Generated fallback; provider keys (committed `docs/reference/tools/leases-2.json`): `sessionId`, `lease_id`, `parcel_id`, `dry_run`, plus common keys. `managerId`/`manager_id` (read by handler) are not in the provider schema; default owner authority still applies. | source-verified + committed-artifact |
| Registration | `leases.ts#settleNegotiatedLeaseTool` order 28.5 in `leasesToolEntries`, spread once (`registry.ts:177`). | source-verified |
| Availability predicate | `phase: 'M/A/E'`; `hasLeaseBindingAuthority` (owner-only, `registry-types.ts:24-28`) — a provider without `managerId` is the owner and passes. | source-verified |
| Handler | `leases.ts:532-678`: authority gate, session lookup, `subjectKind==='lease'`, accepted offer, `note!=='settled'`, parcel lookup, `ALREADY_HELD`, landlord choice, rent clamp, unique lease id + `leaseIdentityConflict`, `createLeaseAgreement`, field/parcel/lease mutation, `note:'settled'`. | source-verified |
| Engine mutation | `lease-engine.ts#createLeaseAgreement:236-298` builds `installments` via `splitLeaseRent`, `noticeDay`, `renewalDay`, unique `leaseId`, `sessionId`, `source:'negotiated'`; adds a leased parcel row and a new field. | source-verified |
| Scheduler / Night caller | `finance/obligations-night.ts:408` posts `payableLeaseInstallmentCents` (from `lease-engine.ts:441-451`) for fixed leases; `get_lease_status`/`pendingLeaseSettlements` project obligations. | source-verified |
| Persisted state & invariants | `state.leases.agreements`, `state.land.parcels`, `state.fields`, session `note`; lease id conflict guard at `lease-engine.ts#leaseIdentityConflict:186`. | source-verified |
| Observation / alert | Result returns `{...lease, fieldId, sessionId, agreedPriceCents}`; `get_lease_status` and lease notices/due days observable. | source-verified |
| Ledger / NAV | Rent reaches cash through Night installments. `computeNav` counts only **owned** parcel market value (`scoring.ts:1510-1515`) and records remaining lease rent as a memo liability excluded from the total (`scoring.ts:102-103`, `:825`, `:948`) — no double count. | source-verified |
| **Rent authority** | `advanced-systems.ts#catalogSubjectMarkCents:154-164` returns `parcel.acres × catalogLeaseRentPerAcreCents(state, parcel)` — an **annual total**. `leases.ts:600-601` calls `clampLeaseRentPerAcreCents(agreedPriceCents)` — treats that total as a **per-acre** rate and clamps to `[24,500, 33,000]` (`lease-engine.ts:96-117`, `calibrated-finance.ts:596-601`). The agreed value is therefore always clamped to the ceiling; negotiation cannot change the bound rent. | source-verified |
| Evidence class | All rows source-verified unless marked committed-artifact. | source-verified |

## Gate assessment

### Sale path

- **Exposed — pass.** Registered once, schema admits session/lot/quantity/price.
- **Reachable — pass.** Requires an accepted output session, a live lot and standing; no hidden
  enabling state. `UNKNOWN_LOT`/`INVENTORY_SHORT`/`PRECONDITION_FAILED` are specific and non-destructive.
- **Executed — pass.** Handler validates and routes to the real `sellSpotLot`; state mutates and the
  invariant hub accepts it.
- **Effective — partial.** Cash and standing genuinely change, and the agreed price is honoured for
  a normal lot — but grade-adjusted pricing is bypassed and the band is anchored to the raw mark
  (NSL-03), so the same lot can settle above what any posted outlet would pay.
- **Observable and recoverable — partial.** `EXPIRED`/out-of-band states name `reopen_negotiation`,
  but the settled flag is missing (NSL-09).
- **Settled and durable — pass.** `note:'settled'` once-guard; one cash posting; survives ticks.
- **Repeatable and economical — partial.** Idempotent re-settlement is refused; economics not
  verifiable without a run.

### Lease path

- **Exposed — pass.** Registered once, provider schema admits `sessionId`/`lease_id`/`parcel_id`.
- **Reachable — pass.** Owner authority default, catalog parcel, accepted lease session; specific
  refusal codes (`UNAUTHORIZED_BINDING`, `UNKNOWN_SESSION`, `UNKNOWN_PARCEL`, `ALREADY_HELD`).
- **Executed — pass.** Handler creates a real lease, parcel and field with unique id and notices.
- **Effective — fail.** The bound rent is the published per-acre ceiling regardless of the agreed
  price (NSL-01); the negotiated economic variable does not reach the lease. **No live expiry
  re-check** at lease settlement (NSL-05).
- **Observable and recoverable — partial.** Result echoes `agreedPriceCents` even though the bound
  rent differs, so the agent is misled; no settled flag (NSL-09).
- **Settled and durable — pass.** Lease persists with installments and unique id; NAV/no-double-count
  verified.
- **Repeatable and economical — fail (technical support present, economic intent broken).** A second
  negotiated lease on a different parcel works, but the negotiation cannot move rent.

## Findings in this stage

- **NSL-01 [High]** — lease rent unit mismatch; agreed price never binds (NEG-01 current owner).
- **NSL-02 [High]** — negotiated sale bypasses shared sale gates (lien, hold, byproduct, bushel-only).
- **NSL-03 [Medium]** — grade-blind mark/band and sample-grade price misreport.
- **NSL-09 [Low]** — public session projection omits settled state and outcome reason.

## Verified working (source-verified)

- `settle_negotiated_sale` re-checks expiry at settlement and returns `EXPIRED` with
  `enablingTool:'reopen_negotiation'`, persisting the status flip (`advanced-systems.ts:626-650`).
- Caller `priceCents` is ignored and echoed as `ignoredPriceCents` (`:766`, `:824-826`); the agreed
  price comes from `negotiationAgreedPriceCents` (`:662`).
- `settle_negotiated_lease` uses `nextLeaseSequenceId` plus `leaseIdentityConflict` for a unique id,
  and `createLeaseAgreement` supplies two installments plus notice/renewal days.
- One settlement each: `note:'settled'` guards both handlers; NAV counts no owned value for leased
  parcels and excludes the rent liability memo line from the total.
