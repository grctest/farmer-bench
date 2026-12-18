# Findings and fixes

Every finding is **source-verified** from the current tree unless explicitly
labelled otherwise. Deterministic schema/validation introspection is
module-level only (no dispatcher call, no state mutation, no model provider).
**No finding is runtime-probed**: runtime behavior was not re-probed. Committed
tool manifests and the reference baseline are dated **committed-artifact**
corroboration, not proof that today's source behaves identically. Severity
scale: **Critical** (core-loop blocker, state corruption, harness crash, money
mint), **High** (advertised capability dead, materially misleading, economically
exploitable, major compliance gap), **Medium** (partial mechanic, hidden state,
material agent friction), **Low** (localized schema/document/helper drift).

---

## FCS-C1 — `decide_rent_renegotiation` is uncallable at the public tool boundary

**Severity:** Critical (core-loop blocker). **Evidence class:** source-verified;
committed-artifact corroboration.

**Claim.** The only tool that transitions a rent-renegotiation request to
`accepted`/`refused` cannot carry the two arguments its handler reads. A
provider-facing agent can create pending requests but can never decide one; the
Night expiry sweep eventually closes them. Rent and landlord standing never
change through the advertised renegotiation path.

**Evidence.**
- `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`
  (order 108.5, `decide_rent_renegotiation`) reads
  `stringArgAny(input, 'requestId', 'id')` and
  `stringArgAny(input, 'decision', 'answer')` (803–810), then calls
  `src/farmbench/engine/lease-engine.ts#decideRentRenegotiationForState`
  (1902–2017). There is no hand-written `inputSchema` on this entry.
- Module-level `exportToolSchemas()` introspection (current source):
  `decide_rent_renegotiation` exposes exactly
  `["action","verb","dry_run"]` — no `requestId`/`id`, no `decision`/`answer`.
  `docs/reference/tools/leases-10.json` (**committed-artifact**) shows the same
  three properties.
- `src/farmbench/tools/registry.ts#withRequiredArgs` (738–786) builds generated
  mutation properties from `fallbackArgKeysFor(name)` plus required groups;
  `TOOL_ARG_KEYS_BY_NAME` has no `decide_rent_renegotiation` row, so the global
  key union supplies neither `requestId` nor `decision` (only `id` exists as a
  generic key).
- `src/farmbench/runner/tool-validation.ts#validateToolArgs` (252–327) applies
  `tool.validationInputSchema` (for generated lease mutations,
  `validationSchemaFor('leases', true)`, `additionalProperties: false`).
  Direct checks: `{requestId,decision}` →
  `VALIDATION_ERROR must NOT have additional properties`; `{request_id,answer}`
  → two additional-property errors; `{action:'decide'}` → valid but the handler
  returns `VALIDATION_ERROR` because `requestId`/`decision` are absent.
  `TOOL_ARG_ALIASES` has no mapping for `decision`/`answer`/`requestId`.
- `src/farmbench/providers/prompt.ts#providerToolsForSession` (1070–1087)
  builds provider tools from `exportToolSchemas()`, so the missing keys are what
  the model actually sees.
- `src/farmbench/engine/lease-engine.ts#expireRentRenegotiationsForState`
  (1861–1875), called from `obligations-night.ts#leaseRentNight` (401), marks
  pending requests `expired` at their 14-day deadline; that is the only live
  terminal transition a tool-created request can reach.

**Fix.** Give `decide_rent_renegotiation` a hand-written closed schema whose
properties include `requestId`/`request_id` and a `decision` enum
(`accept|refuse`) with the `answer` alias, and add both keys to the
leases-domain handler-arg surface (`src/farmbench/tools/input-schema-fallbacks.ts`
`TOOL_ARG_KEYS_BY_NAME` / `handlerArgSurfaceFor`) so dispatcher validation and
the ignored-argument policy agree. Re-export the schema through
`exportToolSchemas` and regenerate `docs/reference/tools/leases-10.json` via the
sanctioned script.

**Regression scenarios.**
- Positive: request a renegotiation on a live lease, then call
  `decide_rent_renegotiation` with `{requestId, decision:'accept'}` in the same
  year; the request becomes `accepted`, installments and parcel rent change once,
  and landlord standing moves by +1.
- Negative: a repeat decision returns `ALREADY_DECIDED` and moves no money or
  standing; a decision with a missing/invalid `decision` is refused at the
  boundary with a specific `VALIDATION_ERROR` (not silently ignored).

---

## FCS-C2 — Flex and crop-share lease terms cannot be selected from the public tool surface

**Severity:** Critical (core-loop blocker). **Evidence class:** source-verified;
committed-artifact corroboration.

**Claim.** The persona's defining capability — choosing `flex` or `crop_share`
terms per parcel — is only implemented in `create_lease`, and that tool's
exported schema omits `structure`. Every other lease creator hard-codes
`fixed` or `grazing`, so a provider-facing agent can only create fixed cash-rent
leases. `settle_crop_share` then refuses those leases with
`VALIDATION_ERROR only crop_share and flex leases settle through shares`.

**Evidence.**
- `src/farmbench/tools/registry/leases.ts#create_lease` (order 28, lines
  380–525) reads `structureRaw = stringArg(input, 'structure') || 'fixed'`
  (447) and passes it to `createLeaseAgreement` (471–479). It has no
  hand-written `inputSchema`; its description never names `structure`.
- Module-level `exportToolSchemas()` introspection: `create_lease` exposes
  `parcel_id`, `leaseId`, `acres`, `annualRentCentsPerAcre`, `landlord_id`,
  `structure_id`, `action`, `dry_run`, … (404 props) but **not `structure`**.
  `docs/reference/tools/leases.json` (**committed-artifact**) matches.
- All other creators hard-code the structure:
  `leases.ts#settle_negotiated_lease` (621) `structure:'fixed'`;
  `land-auctions.ts#bid_on_land_auction` (517) `structure:'fixed'`;
  `leases.ts#lease_pasture` (1505) `structure:'grazing'`.
  A source-wide search found no other assignment of `flex`/`crop_share` to a
  live lease creator.
- `src/farmbench/tools/registry/leases.ts#settle_crop_share` (1642–1653)
  rejects any structure other than `crop_share`/`flex`, so the advertised
  settlement tool has no reachable lease to settle.
- `src/farmbench/engine/lease-engine.ts#createLeaseAgreement` (236–298) supports
  all four structures, confirming the engine is ready and the gap is at the
  tool-schema boundary.

**Fix.** Add a hand-written closed `inputSchema` for `create_lease` that
declares `parcelId`/`parcel_id` (required alternative), `acres`,
`leaseId`, `landlordId`, `managerId`, and a `structure` enum
`['fixed','flex','crop_share']` (with the `lease_pasture` creator keeping
`grazing`), plus `annualRentCentsPerAcre` explicitly marked ignored (see
FCS-L4). Register `structure` in `TOOL_ARG_KEYS_BY_NAME['create_lease']` so
dispatcher validation and the ignored-argument policy classify it as honoured.
Regenerate `docs/reference/tools/leases.json`.

**Regression scenarios.**
- Positive: create a lease with `structure:'crop_share'`, harvest a graded
  bushel lot, call `settle_crop_share`, and observe the Night landlord-half
  rent posting and matching NAV liability.
- Negative: an unknown `structure` value is refused with `VALIDATION_ERROR`
  before any agreement/parcel/field is written; a fixed lease cannot produce a
  crop-share settlement item.

---

## FCS-H1 — A lease created after an installment day never pays that year's rent, and status/NAV hide it

**Severity:** High (prior FL-1, re-verified at current symbol owners).
**Evidence class:** source-verified.

**Claim.** Rent posts only when the clock equals day 1 or day 215. A lease
created on day 216 (or any day after 215) has both installment days already
behind it, so it pays no rent that year. `get_lease_status` marks both
installments `unpaid:false` once the clock passes them, and NAV's
`contractedLeaseRentCents` marks them paid, while the payable wall can show them
as overdue — three public reads disagree and there is no settlement path.

**Evidence.**
- `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` (393–501):
  `if (clock.day === 1 || clock.day === 215) { const amount =
  payableLeaseInstallmentCents(...) … }`; no other day posts rent.
- `src/farmbench/engine/lease-engine.ts#leaseRentDueToday` (421–434) and
  `#payableLeaseInstallmentCents` (441–451): exact-day match only; flex and
  crop-share excluded.
- `src/farmbench/tools/registry/leases.ts#get_lease_status` (1919–1927):
  `unpaid: !terminated && structure!=='flex' && structure!=='crop_share' &&
  day >= state.clock.day` — on day 216 both `day >= clock.day` are false, so
  the missed installments are hidden.
- `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` (1523–1547):
  `paid = LEASE_INSTALLMENT_DAYS.map(day => day < state.clock.day)`; on day 216
  both are `true`, so the full annual rent is excluded from `outstandingObligationsCents`
  (1554–1585) and from the `leaseRentLiability` audit line (948/998).
- `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`
  (219–253) instead marks the same installments `pastUnpaid` when no once-key
  exists, so `get_upcoming_obligations` reports them as overdue payables.
- `src/farmbench/tools/registry/leases.ts#create_lease` (471–525) records no
  `startDay`; `createLeaseAgreement` (236–298) has no start-date seam.

**Fix.** Persist `startYearIndex`/`startDay` on `LeaseAgreement` (set by every
creator), and in `leaseRentNight` settle every still-unpaid installment of the
current term from the start day onward (prorated or full first installment),
keyed once per lease/year/day. Make `get_lease_status#upcoming` compute `unpaid`
from the persisted once-key/`uncovered_obligation` marker instead of
`day >= clock.day`, and make `contractedLeaseRentCents` use the same paid
authority so NAV cannot treat an unposted installment as paid.

**Regression scenarios.**
- Positive: create a lease on day 30; by day 215 the full (or correctly prorated)
  annual rent has posted once, `get_lease_status` shows both installments paid,
  and NAV's lease-rent liability is zero.
- Negative: create a lease on day 216; the current year's rent is either posted
  at creation or shown as an overdue payable **and** retained in NAV obligations;
  no second Night pass posts it twice.

---

## FCS-M1 — The payable wall and cash-flow projection misstate crop-share and flex obligations

**Severity:** Medium (prior FL-5, re-verified). **Evidence class:** source-verified.

**Claim.** `get_upcoming_obligations` and `project_cash_flow` add the *scheduled
item's* `amountCents` to the payable wall. For crop-share that is the **gross**
revenue of the reserved lot, not the landlord half the tenant owes; for flex it
is the base annual rent, not the state-derived flex amount. The projected
shortfall is therefore wrong.

**Evidence.**
- `src/farmbench/engine/finance/obligations-night.ts` `PAYABLE_SCHEDULED_KINDS`
  (52–57) includes `CROP_SHARE_KIND`, and lines 126–138 push
  `item.amountCents ?? 0` for every such scheduled item.
- `src/farmbench/tools/registry/leases.ts#settle_crop_share`: flex item stores
  `amountCents: agreement.annualRentCents` (1724) even though its quoted
  `landlordCents` is computed at 1686–1699; crop-share item stores
  `amountCents: revenueCents` (1857) even though
  `cropShareSettlementCents(...).landlordCents` is computed at 1843–1846 (the
  landlord half).
- `src/farmbench/tools/registry/finance.ts#get_upcoming_obligations` (1177)
  spreads `upcomingObligationItems`; `#project_cash_flow` (1237–1251) subtracts
  its inflated `totalCents` from cash to derive `shortfallCents`.
- Contrast `src/farmbench/engine/lease-engine.ts#pendingLeaseSettlements`
  (1445–1553), which *does* publish a state-derived `quotedLandlordCents` for
  both branches; the payable wall ignores it.

**Fix.** In `upcomingObligationItems`, for `item.kind === CROP_SHARE_KIND`,
price the payable from the same authority as Night settlement — call
`lease-engine.ts#pendingLeaseSettlements(state)` and use
`quotedLandlordCents` (falling back to the scheduled amount only when no quote
exists), instead of `item.amountCents`. Store the landlord-half amount on the
scheduled item at creation as a secondary mirror. Keep `project_cash_flow` on
the same authority.

**Regression scenarios.**
- Positive: schedule a 100 bu corn crop-share lot at 500¢/bu (50,000¢ gross);
  `get_upcoming_obligations` shows a 25,000¢ lease obligation, and Night posts
  25,000¢ rent.
- Negative: a caller-supplied `priceCentsPerUnit`/`bushels` on
  `settle_crop_share` is echoed as ignored and cannot inflate or erase the wall
  amount; flex shows the engine quote floored at the agreed annual rent.

---

## FCS-M2 — Rent renegotiations have no per-lease/per-year accept guard (latent exploit)

**Severity:** Medium (prior FL-2, re-verified; currently masked by FCS-C1).
**Evidence class:** source-verified.

**Claim.** Multiple pending requests can be opened for the same lease in one
year, and `decideRentRenegotiationForState` checks only request status/expiry and
lease liveness — not `lastRenegotiatedYearIndex` and not whether another request
for that lease was already accepted that year. Each accept adds +1 landlord
standing and rewrites rent from the *current* (possibly already raised) rent,
with no absolute published band clamp. Once FCS-C1 is fixed, stacked accepts can
compound rent and farm standing.

**Evidence.**
- `src/farmbench/tools/registry/land-auctions.ts#request_rent_renegotiation`
  (697–774) appends a request with id
  `RENEG-${year}-${day}-${renegotiations.length+1}`; no per-lease or per-year
  guard. `src/farmbench/tools/registry/community.ts#negotiate_lease` (1687–1763)
  is a second request path with the same effect.
- `src/farmbench/engine/lease-engine.ts#decideRentRenegotiationForState`
  (1902–2017): guards `UNKNOWN_REQUEST`, `ALREADY_DECIDED`, `EXPIRED`,
  `LEASE_UNAVAILABLE`, `NOT_ACCEPTABLE` only; `standingDelta = +1` on accept
  (1969); `withLeaseAnnualRent(...)` (1991–1996) stamps
  `lastRenegotiatedYearIndex`/`lastRenegotiatedDay` but never reads them.
- `#renegotiateLeaseRent` (999–1072) bounds the request to
  `[0.9, 1.1] × fairAnnualRentCents` where `fair` is derived from the *current*
  rent and landlord score; no `clampLeaseRentPerAcreCents` call. Stacking
  requests therefore compounds by up to ~10% per accept and pushes standing
  toward 100 (`REPUTATION_MAX_SCORE`), which lowers renewal rent through
  `#leaseRentMultiplier` (695–699).

**Fix.** In `decideRentRenegotiationForState`, refuse with a new
`ALREADY_RENEGOTIATED` code when any accepted request for the same lease has
`decidedYearIndex === state.clock.yearIndex`, or when
`agreement.lastRenegotiatedYearIndex === state.clock.yearIndex`. Apply the
published `clampLeaseRentPerAcreCents` band to `newAnnualRentCents` as an
absolute ceiling. In `request_rent_renegotiation` and `negotiate_lease`, refuse
a second pending request for the same lease in the same crop year.

**Regression scenarios.**
- Positive: one request per lease per year is accepted; rent changes once and
  standing moves +1 once; a second request that year is refused with a specific
  code.
- Negative: two pending requests created on days 1 and 2 cannot both be
  accepted; an expired request cannot move rent or standing; rent never exceeds
  the published per-acre band.

---

## FCS-L1 — One termination notice is written under two application keys

**Severity:** Low (prior FL-4; the functional F1 stale-notice bug is *not*
reproduced). **Evidence class:** source-verified.

**Claim.** `give_lease_notice` stores the same notice twice — a year-stamped
four-segment key and a legacy three-segment key — in
`programsState.applications`. The renewal reader prefers the year-stamped key
and clears both, so a stale notice cannot end a later term (F1 resolved), but
the duplicate record remains.

**Evidence.**
- `src/farmbench/tools/registry/leases.ts#give_lease_notice` (1981–1990):
  `legacyKey = lease_notice:${leaseId}:${filedDay}`,
  `key = ${legacyKey}:${yearIndex}`, and both are appended after filtering all
  `lease_notice:${leaseId}:` entries.
- `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` (1598–1618)
  prefers the entry with `split(':')[3] !== undefined`; `staleNotice` makes a
  wrong-year notice non-authoritative; line 1646–1648 clears all notice entries
  for the lease.

**Fix.** Write only the year-stamped key; keep the legacy three-segment form as
a read-only fallback in `renewLeasesOnNoticeDay` and `get_lease_status` for
saved-state compatibility. Add an invariant that a lease has at most one notice
entry per year.

**Regression scenarios.**
- Positive: one notice on day 30 ends the lease at renewal and no notice entry
  survives into the next term.
- Negative: a saved three-segment-only notice from an older state is still read
  correctly for its own year and does not end a later term.

---

## FCS-L2 — `lease_pasture` silently discards caller values and never populates `ignoredArgs`

**Severity:** Low (prior FL-6, re-verified). **Evidence class:** source-verified.

**Claim.** When a `fieldId` is supplied, the handler prices/records the bound
field's acres rather than the caller's `acres`; on a per-AUM lease a supplied
`rateCentsPerAcre` is computed but unused. The declared `ignoredArgs` array is
never filled, so neither discard is disclosed to the caller.

**Evidence.**
- `src/farmbench/tools/registry/leases.ts#lease_pasture` (1319–1580):
  `const ignoredArgs: string[] = []` (1327) is returned unchanged at 1577;
  `const acres = boundField === undefined ? quotedAcres : boundField.acres`
  (1401) overrides caller acres; `ratePerAcre` is clamped at 1331–1334 but
  `grazingLeaseCents` (1423–1434) receives it only on the per-acre branch.

**Fix.** Append the overridden `acres` and any unused rate key to `ignoredArgs`
when the bound field or the per-AUM basis makes them non-authoritative; keep
the capacity guard (`CAPACITY_EXCEEDED`) unchanged.

**Regression scenarios.**
- Positive: lease pasture by 40 AUM at 2,000¢/AUM on a bound 40-acre field;
  rent is 80,000¢ and the response names any ignored acre/rate overrides.
- Negative: supplying both bases still fails with the published
  `grazing leases price by acres or by AUM, not both` validation error before
  any state is written.

---

## FCS-L3 — `get_lease_status` reports `noticeMissed` before the notice deadline

**Severity:** Low. **Evidence class:** source-verified.

**Claim.** `noticeMissed` is true whenever no notice is filed, including early
in the term before day 185, so the status tool looks alarming all season.

**Evidence.** `src/farmbench/tools/registry/leases.ts#leaseNoticeStatus`
(220–256): `noticeMissed: !noticeForCurrentTerm || noticeFiledDay === null ||
undefined || noticeFiledDay > noticeRequiredDay` with no comparison against
`currentYearIndex`/current day. The engine's actual decision uses
`renewLeasesOnNoticeDay` (1583–1715) on day 185 only.

**Fix.** Return `noticeMissed` true only when the current absolute day has
passed the term's notice deadline and no timely notice is filed; otherwise
publish `daysUntilNotice` and `noticeWindowOpen`.

**Regression scenarios.**
- Positive: day 10 with no notice → `noticeMissed:false`, `daysUntilNotice:175`.
- Negative: day 186 with no notice for the current term → `noticeMissed:true`.

---

## FCS-L4 — Generated lease schemas leak the global fallback union and `create_lease` advertises a caller rate it discards

**Severity:** Low (localized schema/document drift). **Evidence class:**
source-verified; committed-artifact corroboration.

**Claim.** `lat.md/tool-catalog.md#Provider schema surface` and the changelog
state that generated mutation schemas keep only described arguments plus the
action verb, but `withRequiredArgs` replaces the narrowed property table with
`fallbackArgKeysFor(name)` plus the ~400-key global `COMMON_TOOL_ARG_KEYS`. Every
required-args lease tool (`create_lease`, `lease_pasture`, `settle_crop_share`,
`give_lease_notice`, `terminate_lease`, `request_rent_renegotiation`,
`bid_on_land_auction`) therefore exposes hundreds of unrelated keys — which is
also *why* `structure` (FCS-C2) and `decision` (FCS-C1) are missing rather than
present. Separately, `create_lease`'s description says rent "defaults … when no
rate is supplied", but the handler always derives it from the catalog and echoes
any caller `annualRentCentsPerAcre` in `ignoredArgs`. The prompt's expected
`lat.md/validity-evidence.md#…Agent-readiness v4 remediation sweep` subsection
does not exist in the current doc (its "Coverage and methodology" section has
no such heading).

**Evidence.**
- `src/farmbench/tools/registry.ts#withRequiredArgs` (738–786), `#fallbackInputSchema`
  (435–464), `#mutationToolArgKeys` (392–413), `#canonicalizeProviderSchema`
  (468–488); `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`
  (1401–1420). Introspected `create_lease` property count: 404.
- `src/farmbench/tools/registry/leases.ts#create_lease` (427–430, 520–523):
  `catalogLeaseRentPerAcreCents(...)` is authoritative; caller key echoed in
  `ignoredArgs`.
- `lat.md/tool-catalog.md` line 168; `lat.md/validity-evidence.md` lines 57–100.

**Fix.** In `withRequiredArgs`, intersect `knownKeys` with the already-narrowed
`mutationToolArgKeys` set before projecting properties (keep only required group
keys plus described keys), then add `structure`, `requestId`/`decision` etc. as
explicit hand-written schemas per FCS-C1/C2. Reword `create_lease`'s description
to state that caller rent is never accepted. Add the expected remediation-sweep
subsection (or amend the prompt's cross-reference) in `lat.md/validity-evidence.md`.

**Regression scenarios.**
- Positive: `exportToolSchemas()` for `create_lease` lists only its documented
  arguments plus required alternatives and `structure`; a hand-written tool
  schema stays unchanged.
- Negative: a generated mutation schema no longer accepts unrelated keys such
  as `airTemperatureC`; the ignored-argument policy report has no new
  unclassified entries.

---

## FCS-L5 — Renegotiation request ids derive from array length rather than a persisted high-water mark

**Severity:** Low (prior FL-3, re-checked at current owners). **Evidence class:**
source-verified.

**Claim.** The two request creators build ids from
`renegotiations.length + 1`. This is collision-free only because requests are
never pruned; the lease creators themselves were already fixed to use the
highest persisted suffix (`nextLeaseSequenceId`), so lease-id reuse is **not**
reproduced. The residual is a robustness/id-authority drift on the request seam
that `decideRentRenegotiationForState` keys on alone.

**Evidence.**
- `src/farmbench/tools/registry/land-auctions.ts:744`:
  `RENEG-${year}-${day}-${renegotiations.length+1}`.
- `src/farmbench/tools/registry/community.ts:1738`:
  `RENEG-COMMUNITY-${year}-${day}-${renegotiations.length+1}`.
- `src/farmbench/engine/lease-engine.ts#nextLeaseSequenceId` (219–232) is used
  by `create_lease` (459), `settle_negotiated_lease` (605), `lease_pasture`
  (1475) and `bid_on_land_auction` (496); `assertStateInvariants` (1417–1420)
  enforces lease-id uniqueness.

**Fix.** Add `nextRentRenegotiationId(renegotiations, prefix)` using the highest
numeric suffix (mirroring `nextLeaseSequenceId`) and use it in both creators.

**Regression scenarios.**
- Positive: create then expire/remove a request and create another; ids remain
  distinct and a decision targets the intended request.
- Negative: a duplicate request id is refused before any rent or standing is
  touched.

---

## Resolved since prior audit

These items were re-derived from current source and are **not** reported as
open. The prompt's post-remediation notes are treated as **historical** leads.

1. **Lease-id reuse (former FL-3 as stated).** Current source routes every lease
   creator through `src/farmbench/engine/lease-engine.ts#nextLeaseSequenceId`
   (highest persisted numeric suffix), and `assertStateInvariants` enforces
   uniqueness at 1417–1420. No count-based lease id remains. (The residual
   request-id seam is FCS-L5 above, reported at its current owner.)
2. **Stale termination notice ending a later term (former F1).** Not
   reproduced: `renewLeasesOnNoticeDay` (1598–1618) prefers the year-stamped key,
   treats a wrong-year notice as `staleNotice`/null, and clears all notice
   entries for the lease it acted on; `terminate_lease` (2051–2053) clears them
   too. Only the duplicate write remains (FCS-L1).
3. **Duplicate-lease-id brick of the invariant sweep.** `leaseIdentityConflict`
   (186–216) is called by all creators and returns `DUPLICATE_LEASE_ID`,
   `PARCEL_ALREADY_LEASED` or `FIELD_ALREADY_LEASED` before any write.
4. **Rent-renegotiation expiry.** `expireRentRenegotiationsForState` (1861–1875) has a
   live Night caller in `leaseRentNight` (401) and is re-checked at decision
   time (1917–1938); the expiry defect is not reproduced.
5. **Shortfall suppression.** `leaseRentNight` keys the shortfall per
   lease/day/year (`lease_rent:${id}:${day}`, 488–497), so a day-1 shortfall no
   longer suppresses the day-215 posting.
6. **Prior audit's own status.** The prompt records "None confirmed" for its
   matching audit; no finding is carried forward on that basis. Every open item
   above was independently re-derived from current source.
