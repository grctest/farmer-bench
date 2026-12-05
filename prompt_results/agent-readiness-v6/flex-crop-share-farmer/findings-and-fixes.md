# Findings and fixes — flex/crop-share farmer (80)

## Critical
### F-LEASE-1 — Caller leaseId never duplicate-checked; run bricks at next invariant sweep (prompt F2 id reuse)
- Evidence: `create_lease` accepts any `leaseId` (`leases.ts:420-423`), parcel guard only (`:380-382`); same pattern `lease_pasture:1278-1280`, `settle_negotiated_lease:553-556`; default ids from `agreements.length+1` collide with caller ids. Invariants `assertUnique(leaseId)` (`invariants.ts:1311-1314`), leased parcel (`:1315-1320`), leased field (`:1321-1328`) throw TypeError on the **next** tick after the OK return. Same class: second `lease_pasture` on one bound field (duplicate pastureFieldId) or same parcelId.
- Fix: in each creation handler (`leases.ts#create_lease`, `#lease_pasture`, `#settle_negotiated_lease`, auction rent win `land-auctions.ts:431`) reject `DUPLICATE_LEASE_ID` when `agreements.some(a=>a.leaseId===leaseId)`, and for pasture also when an active agreement already binds `parcelId`/`pastureFieldId`; generate defaults via a monotonic sequence (funds `cropshare_request_seq` pattern, `leases.ts:1452-1459`) instead of length+1.
- Regression (+): two leases, distinct caller ids, both settle rent. (−): second create with same leaseId (and each pasture variant) returns the duplicate code with state deep-equal to before, and the following tick's invariants pass.

## High
### F-LEASE-2 — Second same-year rent shortfall silently dropped (prompt F4 shortfall gap)
- Evidence: `postUncoveredObligation` marker `` `${prefix}${source}:${year}` `` (`obligations-night.ts:297`); `leaseRentNight` source is `lease_rent:<leaseId>` with no day (`:407-413`) ⇒ day-1 shortfall marker suppresses day-215. Covered part still posts (`:381-405`), so expense+payable understate by the second shortfall; NAV overstated.
- Fix: include the installment day in the source for lease rent (`lease_rent:<id>:<day>`) or add day to the marker composition in `postUncoveredObligation` for this caller.
- Regression (+): cash covers neither installment ⇒ both days post rent expense (covered 0 + payable = full installment each day). (−): same Night run twice ⇒ payable posted once per installment (idempotent).

## Medium
### F-LEASE-3 — Notice year segment written but never read; stale notices persist (prompt F1)
- Evidence: stage 4 (write `leases.ts:1750-1757`; readers `lease-engine.ts:1339-1345`, `leases.ts:1697-1710`; no cleanup on renewal/termination).
- Fix: parse segment [3] and require `noticeYearIndex === clock.yearIndex-?` matching the renewal term (store/compare against `agreement.noticeYearIndex`); delete/replace entries at renewal in `renewLeasesOnNoticeDay` and in `terminate_lease`; drop the legacy no-year key on next write (already filtered on write `:1753-1755` — keep, readers must prefer year-qualified).
- Regression (+): timely notice in term year ⇒ terminates at that term's day-185 renewal. (−): no notice this term but stale prior-year entry ⇒ status `noticeMissed:true` and lease renews; re-created lease reusing an old id gets no inherited notice.

### F-LEASE-4 — Renegotiation deadline unenforced (expiry helper has no caller)
- Evidence: `expireRentRenegotiationsForState` grep = definition only (`lease-engine.ts:1567`); `decideRentRenegotiationForState` never checks deadline (`:1607-1641`); tool description promises a deadline (`land-auctions.ts:587,693`).
- Fix: call the expiry sweep from Night (e.g. in `settlementSweepsNight`, `lending-night.ts:119-159`) and reject decide on/after deadline with the expired status.
- Regression (+): decide within window applies clamped rent + parcel sync. (−): decide after deadline ⇒ rejected, rent unchanged, request shows expired in status.

### F-LEASE-5 — Flex/crop-share preview does not bind Night; flex posting cash-blind; share/input terms hard-coded
- Evidence: stage 5 (flex scheduled `amountCents`=base vs preview with bonus `leases.ts:1509` vs `:1473-1484`; Night fresh cycle `lease-engine.ts:1101`; flex full cash posting `:1169-1190`; crop-share input cost 0/share 50% `:1272-1276`).
- Fix: persist the previewed `landlordCents` in funds at schedule time and post exactly it (or store cycle+revenue snapshot and recompute identically); route flex through the same covered/shortfall split as `leaseRentNight`; store landlordSharePct/inputShare on the agreement at creation if negotiable terms are intended, else document fixed 50/50 in the tool description.
- Regression (+): preview landlordCents == Night posting for flex (with bonus) and crop-share at a moved market price. (−): flex with cash=0 ⇒ payable booked, cash never negative from this path, landlord standing docked once.

## Low
### F-LEASE-6 — Misleading readouts: `ignoredArgs` lists honored pasture rates; `upcomingRent` lists flex/share amounts; bid units ambiguous
- Evidence: stage 6 `leases.ts:1180-1184`; stage 1 `leases.ts:1700-1708`; stage 2 `registry.ts:319` + `land-auctions.ts:433`.
- Fix: compute pasture `ignoredArgs` as supplied-but-unused only (e.g. the non-selected basis); omit flex/share from `upcomingRent` amounts or label `settled_by_share`; split bid schema by lot kind (per-acre for rent lots).
- Regression: honored per-AUM call returns `ignoredArgs:[]`; rent-lot total-cents bid rejected/normalized explicitly.

### F-LEASE-7 — Termination settlements advisory-only (disclosed)
- Evidence: `leases.ts:1845-1873` early-termination/improvement compensation computed, "no cash posts until an enabling tool settles" — no such settling tool found for lease improvements (`leaseImprovementCompensationCents` caller = this advisory only; grep-verified).
- Fix: either post via a settle path or remove the advisory fields. Regression: terminate with recorded improvement fund ⇒ cash moves by the advisory amount (if implemented) or fields absent.

## Prompt-note reconciliation
- F1 (notice year): still open — stage 4/F-LEASE-3. F2 (id reuse): still open, Critical — F-LEASE-1. F3 (flex amount): confirmed as preview/scheduled mismatch — F-LEASE-5 (no mint found). F4 (shortfall receivables): confirmed as dropped second shortfall — F-LEASE-2. "None confirmed resolved" in the prompt note is consistent with current source for these four.

## Verdict recap
Technical: Partially functional. Economic: Not verifiable (flex one-sided by construction). Runtime: not probed.
