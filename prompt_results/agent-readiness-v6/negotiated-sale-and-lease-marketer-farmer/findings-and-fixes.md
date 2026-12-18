# Findings and fixes — negotiated sale and lease marketer

Verdict **Partially functional**: the session, counterquote, relationship, sale-settlement and
expiry rails are live and source-verified, but the negotiated lease does not bind the agreed rent and
the negotiated-sale outlet skips shared sale gates. Severity reflects risk to a scored 365-day run.
All claims are **source-verified** unless explicitly labelled committed-artifact or historical. No
tests, dispatcher probe or live model were run; each fix is paired with a proposed regression
scenario that an operator can run later (not executed here).

---

## NSL-01 [High] — Negotiated rent never binds: annual total clamped as a per-acre rate

**Where.** Fair-price mark: `src/farmbench/tools/registry/advanced-systems.ts#catalogSubjectMarkCents:154-164`
returns `Math.round(parcel.acres * catalogLeaseRentPerAcreCents(state, parcel))` — an **annual total**
(e.g. `river_bottom_80` at 80 acres × ~26,000 c/acre ≈ 2,080,000 c). Binding:
`src/farmbench/tools/registry/leases.ts#settleNegotiatedLeaseTool:600-601` calls
`clampLeaseRentPerAcreCents(agreedPriceCents)` and passes the result as `annualRentCentsPerAcre` to
`createLeaseAgreement` (`:617-626`). The clamp band is `[24,500, 33,000]` c/acre
(`engine/lease-engine.ts#LEASE_RENT_PER_ACRE_BAND_CENTS:96-117`, `engine/calibrated-finance.ts:596-601`).

**Why.** The accepted offer's agreed price is ~1.9–2.2M cents, always far above 33,000, so the clamp
returns the ceiling every time. `createLeaseAgreement` then multiplies by acres, producing a rent of
`acres × 33,000` regardless of negotiation. The negotiated economic variable is discarded; the
handler even echoes the unrelated `agreedPriceCents` in its result (`:674`), misleading the agent.

**Lineage.** This is NEG-01 re-confirmed at its **current** symbol owner. The originally described
form ("`catalogSubjectMarkCents` has no `lease` branch") is resolved — the branch now exists — so it
is not re-reported as open. The still-open economic defect is this unit mismatch.

**Fix.** In `leases.ts#settleNegotiatedLeaseTool`, convert the session's annual-total agreed price to
a per-acre rate before clamping: `const annualRentCentsPerAcre = clampLeaseRentPerAcreCents(agreedPriceCents / parcel.acres);`
rounding to whole cents. Keep the catalog mark as the annual total (it matches the buyer/landlord
session semantics); alternatively change `catalogSubjectMarkCents`'s lease branch to return
`catalogLeaseRentPerAcreCents(state, parcel)` and keep settlement's per-acre clamp — but do both,
not one. Publish the chosen unit on the session (`unit: 'USD/year' | 'USD/acre/year'`) in
`publicNegotiationSessions` so the band shown to the agent uses the same unit. Return the bound
`annualRentCents`/`annualRentCentsPerAcre` (not the raw agreed total) in `data`.

**Positive regression scenario.** Open a lease session on `river_bottom_80`, negotiate a *low*
in-band agreed price and settle; then repeat with a *high* in-band agreed price on another parcel.
Assert `lease.annualRentCentsPerAcre` equals `agreedPriceCents / parcel.acres` (rounded) and is
strictly lower in the first case — i.e. the negotiated concession changes the bound rent.

**Negative regression scenario.** Force an out-of-band agreed total (e.g. 100 cents or 100,000,000
cents) and assert the bound per-acre rent is clamped into `[24,500, 33,000]`, the lease id is unique
and no cash posts at bind time (rent still settles only on Night installments).

---

## NSL-02 [High] — `settle_negotiated_sale` bypasses the shared sale gates

**Where.** `src/farmbench/tools/registry/advanced-systems.ts#settleNegotiatedSaleTool:606-833`. Grep
confirms no `lienSaleGuard`, `lienSaleStatusForLot`, `lotConsumptionBlock`,
`lotGradeHoldQuarantineBlock`, `byproductSaleGate` or `bushelOnlyLotBlock` anywhere in the file.
Compare `src/farmbench/engine/market-system.ts:1510-1572` (Night fill) and
`src/farmbench/tools/registry/markets-tool-sell-spot.ts:431` (daytime `sell_spot`), which call them.
`markets.ts#sellSpotLot:994-999` only checks `gradedLotSettlementBlock` (withdrawal/expired).

**Why.** A pledged lot, an active residue hold/quarantine/unsound grade, a byproduct-restricted lot
or a non-bushel lot can be laundered through negotiation for cash, defeating the lender's co-payee
claim and the food-safety/unit gates that every other outlet enforces. Lineage: prior sales-audit
F1/F2, re-derived from current source.

**Fix.** In `advanced-systems.ts#settleNegotiatedSaleTool`, before `sellSpotLot`, resolve the lot and
call the same authorities in the same order as `sell_spot`: `bushelOnlyLotBlock(lot)`,
`lotGradeHoldQuarantineBlock(lot, state.clock)`, `lotConsumptionBlock(lot, state.clock, { seed,
requireTraceability })`, `byproductSaleGate(lot.productId)` and
`lienSaleStatusForLot(state, lot.id)` / `lienSaleGuard`. Return each gate's `code`, `reason` and
`enablingTool` (`pay_off_lien`/`release_lien`, `get_food_safety_status`, `dispose_expired_finished_good`)
without mutating the session or inventory.

**Positive regression scenario.** With a pledged lot that `sell_spot` refuses with
`SALE_REQUIRES_LIEN_RELEASE`, an accepted negotiated sale of the same lot must return the same code
and `enablingTool`, leave the lot in inventory and post no cash.

**Negative regression scenario.** A clean, unpledged, in-band bushel lot with no hold still settles
once, consumes the lot, posts the balanced ledger entry and flips `note:'settled'`.

---

## NSL-03 [Medium] — Grade-blind band and authoritative price; sample-grade misreport

**Where.** `advanced-systems.ts#settleNegotiatedSaleTool:736-798`: `markCents = marketPrice(market,
marketCrop(lot.productId)) || lot.valueCents / lot.quantity` (raw mark), used both for the band
(`:740`) and as `authoritativePriceCentsPerUnit` passed to `sellSpotLot` (`:797`). Passing that
argument skips `spotQuoteForLot` (`markets.ts:1014-1017`) and therefore `settledLotPriceCents`' grade
adjustment. At `markets.ts:1036-1039`, a `sample`-grade lot settles at `authoritativePriceCents` (raw
mark) while the handler reports `priceCents: agreedPriceCents` (`:823`).

**Why.** The band is 0.5×–2× the **raw** mark, not the grade-adjusted quote, so a low-grade lot can
negotiate far above what any posted outlet pays; and for `sample` lots the reported price differs
from the settled price. Lineage: prior sales-audit F3/F6 (band disclosed from a different mark is
NSL-06 here).

**Fix.** Derive the mark from the canonical lot reader: `const quote = spotQuoteForLot(state,
lot.id, session.counterpartyId, allowOrnamental);` use `quote.priceCentsPerUnit` (or
`settledLotPriceCents`) for both `markCents` and the authoritative price, and refuse when
`quote.refusal` is present. Report the actual settled unit price as `sale.revenueCents / quantity`
instead of `agreedPriceCents`, or explicitly label `agreedPriceCents` as the deal term and add
`settlePriceCents`.

**Positive regression scenario.** A `C`-grade lot (0.72× grade factor) whose raw mark is 500 c cannot
settle at an agreed 900 c; settlement uses the grade-adjusted quote and reports that price.

**Negative regression scenario.** A conforming lot with an in-band agreed price still settles at the
agreed price and the reported `settlePriceCents` equals `revenueCents / quantity`.

---

## NSL-04 [Medium] — `make_negotiation_offer` provider schema omits `quantity`/`unit` and marks `priceCents` readOnly

**Where.** `advanced-systems.ts#makeNegotiationOfferTool:520-528` has no hand-written schema, so
`registry.ts#fallbackInputSchema` + `mutationToolArgKeys:391-413` narrow it to described words.
Committed manifest `docs/reference/tools/negotiation-3.json` shows `priceCents` with
`readOnly: true` (from `input-schema-fallbacks.ts#READ_ONLY_IGNORED_ARG_KEYS:764-780`) and no
`quantity` or `unit`, although the handler reads all three (`advanced-systems.ts:555-572`).
`PRICE_ARGS_USED_BY_TOOL:783-793` whitelists `priceCents` for this tool but does not clear its
`readOnly` flag.

**Why.** A schema-conforming provider cannot express a unit-bound offer, and the writable price is
advertised as output-only; the offer-time quantity/unit guards are unreachable from the public
surface (lineage: prior F8, now a schema defect).

**Fix.** Give the tool an explicit `schemaWithExtraArgs('make_negotiation_offer','negotiation',{
priceCents:{type:'number',minimum:1}, quantity:{type:'number',exclusiveMinimum:0},
unit:{type:'string'}})` so the extras override the global `readOnly` fragment; or add a
per-tool override in `input-schema-fallbacks.ts#toolArgSchema` for keys in
`PRICE_ARGS_USED_BY_TOOL`. Keep `ignoredArgs` behaviour for caller `fairPriceCents`.

**Positive regression scenario.** A provider submits `{sessionId, priceCents, quantity: 40, unit:'bu'}`
and the offer persists with quantity/unit; settlement validates them against the lot.

**Negative regression scenario.** An unknown key or a non-positive `priceCents` is rejected by
`validateToolArgs` with `VALIDATION_ERROR` before the handler runs; `fairPriceCents` is still echoed
in `ignoredArgs`.

---

## NSL-05 [Medium] — Lease settlement has no live expiry re-check; accepted sessions have no deadline

**Where.** `src/farmbench/tools/registry/leases.ts#settleNegotiatedLeaseTool:538-678` never calls
`expireNegotiationSession`, unlike `advanced-systems.ts#settleNegotiatedSaleTool:626-650`.
`src/farmbench/engine/observe-alerts.ts:802-818` emits `negotiation_expiry` only when
`session.status === 'open'`, so an `accepted` session that the Night sweep will expire is invisible
in the per-round deadline view. `expireNegotiationSession` does expire accepted sessions
(`negotiation.ts:693`).

**Why.** If an agent settles a lease on a day after the window but before the Night sweep, the
accepted session can still bind; and the agent receives no warning that its accepted deal is about to
go stale. Residual of NEG-02, whose originally described form is resolved.

**Fix.** At the top of `settleNegotiatedLeaseTool`, mirror the sale handler:
`const live = expireNegotiationSession(session, state.clock.yearIndex, state.clock.day);` and if the
status changed, persist it and return `EXPIRED` with `expiresYearIndex`, `expiresDay` and
`enablingTool:'reopen_negotiation'`. In `observe-alerts.ts#namedDeadlines`, include `accepted`
sessions (push the same `negotiation_expiry` key with a distinct kind such as
`negotiation_settlement_due`) so an accepted deal has a visible deadline.

**Positive regression scenario.** An accepted lease session whose window passed returns `EXPIRED`
from `settle_negotiated_lease`, flips to `expired`, and `reopen_negotiation` restores it.

**Negative regression scenario.** An accepted lease session inside its window still binds with a
unique lease id and no notice; an `open` session still shows its existing expiry deadline (no
duplicate rows).

---

## NSL-06 [Medium] — Status read publishes a stale band

**Where.** `src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions:29-31`
computes `markCents = persisted.fairPriceCents` (the mark at open) and `acceptedBand =
negotiatedSaleBand(markCents)`. Settlement re-derives `markCents` from live
`marketPrice(market, marketCrop(lot.productId))` (`advanced-systems.ts:736-740`).

**Why.** Any market move between open and settle changes the enforced band while the status read
keeps showing the old one; an agent can negotiate into a price that looked in-band.

**Fix.** In `publicNegotiationSessions`, compute the mark from the same live authority settlement
uses — resolve the subject lot in `state.inventory`, call `spotQuoteForLot` (or `marketPrice` on its
product) — and pass that mark to `negotiatedSaleBand`; fall back to `persisted.fairPriceCents` only
when no lot resolves. Share one helper between the read and settlement so they cannot diverge.

**Positive regression scenario.** After a seeded market-price move, `get_negotiation_status` shows a
band whose `minCents`/`maxCents` equal the band used by a subsequent `settle_negotiated_sale`.

**Negative regression scenario.** With no price move and a resolvable lot, the published band is
unchanged from today's value; with no lot, the read still returns a non-null band from the
persisted open mark.

---

## NSL-07 [Medium] — Below-threshold offers are `ACCEPTED` then rejected at settlement

**Where.** `src/farmbench/engine/negotiation.ts#submitNegotiationOffer:526-539` accepts every offer at
or below `negotiationAcceptancePriceCents` for `farmer_sells` (`:347-368`), with no band check.
`advanced-systems.ts#settleNegotiatedSaleTool:740-765` then rejects an out-of-band agreed price and
flips the session to `refused` with `note:'out_of_band'`.

**Why.** A lowball locks an `accepted` session that cannot actually settle; the agent only learns at
settlement, after the deal is committed. Lineage: prior sales-audit F5.

**Fix.** In `submitNegotiationOffer`, before the acceptance branch, reject a price outside
`negotiatedSaleBand(fairPriceCents)` with `code:'INVALID'` and data `{band,
reason:'offer outside published engine-mark band'}` (keep the session `open`). Include the band in
every `COUNTERED` result data so the agent can bid within it.

**Positive regression scenario.** A 1-cent offer on a 500-cent mark returns `INVALID` with the
published band and the session stays `open` with no offer appended.

**Negative regression scenario.** An in-band offer still follows today's `ACCEPTED`/`COUNTERED`/
`REFUSED` transition rules and counterquote arithmetic.

---

## NSL-08 [Low] — Duplicate session id and unknown subject fail opaquely

**Where.** `advanced-systems.ts#openNegotiationTool:438-492` uses a caller `sessionId` without
checking `sessions.some(...)` and never resolves the subject (lot/parcel/crop) at open. The duplicate
is caught only by `invariants-advanced-systems.ts#assertNegotiationSession:560-583`, surfacing as
`VALIDATION_ERROR {reason:'INVARIANT_VIOLATION'}` from `dispatcher.ts:1626-1638`.

**Why.** An agent cannot distinguish a duplicate id from an unknown subject and gets no named
recovery hint. Lineage: prior sales-audit F7.

**Fix.** In `openNegotiationTool`, after resolving `subjectId`/`subjectKind`, return
`DUPLICATE_SESSION` when the id already exists and `UNKNOWN_SUBJECT` when the subject cannot be
resolved to a lot (for `output`), a catalog parcel (for `lease`), a crop/product (for `input`) or a
wage band (for `wage`); include the resolved candidates in data.

**Positive regression scenario.** A second `open_negotiation` with the same `sessionId` returns
`DUPLICATE_SESSION` and leaves the original session unchanged.

**Negative regression scenario.** A fresh id with a valid `output` lot still opens with a redacted
session and a seeded reservation.

---

## NSL-09 [Low] — Public session projection omits settled state and outcome reason

**Where.** `advanced-systems-negotiation.ts#publicNegotiationSessions:32-54` maps `status`,
`note` is absent, so a settled session still reads `status:'accepted'`; an out-of-band refusal reads
`refused` with no reason. `settle_negotiated_sale`/`settle_negotiated_lease` set `note:'settled'`.

**Why.** The agent cannot tell a completed deal from an open one, nor why a deal was refused, from
the status tool.

**Fix.** Add `note` and a derived `settled: session.note === 'settled'` to the mapped shape, plus
`lastOutcome` from the latest offer/result code (e.g. `out_of_band`, `expired`, `withdrawn`).

**Positive regression scenario.** After a successful settlement, `get_negotiation_status` returns a
row with `settled:true` and `note:'settled'`.

**Negative regression scenario.** A freshly opened session returns `settled:false` and no outcome;
the hidden reservation fields remain absent (redaction regression guard).

---

## NSL-10 [Low] — No negotiation observation slice; stale lever gate; proxy-only lens

**Where.** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` has no negotiation
slice (grep: no `negotiat`); `observe-alerts.ts:802-818` deadlines only `open` sessions (NSL-05);
`src/farmbench/engine/profit-opportunities.ts:610-611` gates the `negotiation` lever on
`state.fields.length > 0` while its `requires` says "a lot or standing crop to price";
`src/farmbench/runner/lifecycle-drivers-environmental.ts:1412-1418` registers
`44-negotiated-sale-farmer` through `marketLens` (a price proxy), and the committed
`docs/reference/scripted-year-baseline.json:1294-1302` row is therefore not a real-tool lane.

**Why.** The agent cannot see open sessions/bands in its per-round observation, the lever appears on
a farm with no saleable lot, and no committed artifact proves the negotiation tools work end to end.

**Fix.** Add a bounded `negotiation` slice to `buildSalesObservationSlices` (open/accepted counts,
nearest expiry, current band and enabling tool) sourced from `publicNegotiationSessions`; gate the
lever on a saleable inventory lot or an open session (`sell_spot`-style predicate); add a real-tool
persona lane that calls `open_negotiation`/`make_negotiation_offer`/`settle_negotiated_sale` with a
`sell_spot` control arm and regenerate the lens artifact.

**Positive regression scenario.** With a saleable lot and no fields, `get_profit_levers` shows the
negotiation lever as available and `get_observation` carries the negotiation slice.

**Negative regression scenario.** With no lot and no open session, the lever is unavailable and the
observation slice is empty — no fabricated opportunity.

---

## NSL-11 [Low] — `negotiation` domain absent from both dry-run sets; phase inconsistency

**Where.** `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS:235-247` and
`src/farmbench/tools/input-schema-fallbacks.ts#DRY_RUN_DOMAINS:328` both omit `negotiation`;
`advanced-systems.ts#withdrawNegotiationTool:841` is phase `'M/A/E'` while the other negotiation
tools are `'*'`.

**Why.** An agent cannot preview an offer or settlement against isolated state, so it cannot cheaply
check band/expiry outcomes. The phase mismatch is cosmetic (mutations are dispatcher-blocked at
Night) but confusing. Lineage: prior sales-audit F13.

**Fix.** Add `'negotiation'` to both `DRY_RUN_DOMAINS` sets and align `withdraw_negotiation` to
`'*'` (or document the restriction in its description). Ensure `withDryRunEntries` wraps the
negotiation entries and the fallback schemas include `dry_run`.

**Positive regression scenario.** `make_negotiation_offer` with `dry_run:true` returns a
`DryRunPreview` with `stateChanged:false` and a digest, leaving the session untouched.

**Negative regression scenario.** `get_negotiation_status` with `dry_run:true` is rejected with
`VALIDATION_ERROR` at `/dry_run`, as for other read-only tools.

---

## Verified working (not findings)

- **source-verified** — redaction; seeded hidden reservation; caller-forged values ignored; F108-01
  relationship accumulation; Night expiry wiring; live sale-expiry re-check; one settlement per
  accepted session via `note:'settled'`; unique lease id/notices/installments; NAV has no leased-land
  double count; buyer standing unified across negotiation and elevator sale.
- **committed-artifact** — tool manifests under `docs/reference/tools/negotiation*.json` and
  `leases-2.json` corroborate the exported schemas; `scripted-year-baseline.json` corroborates the
  proxy-only lens.
- **runtime-probed** — none. **historical** — prior `44-negotiated-sale-farmer` finding IDs and the
  prompt's NEG-01/NEG-02/F108-01 notes were used only as leads.
