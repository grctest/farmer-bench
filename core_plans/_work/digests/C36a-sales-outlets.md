# Digest C36a - sales-outlets
Scope: 12 audits (agent-sales-readiness-v2). Severity totals: C0 H8 M22 L30 I2.
Audits digested: 61-flower-bouquet, 62-flower-specialty-contract, 63-flower-grade-premium, 64-flower-holiday-demand, 65-oilseed-sunflower-buyer, advice-rumour-price-signal, agritourism-season-revenue, cash-bid-weight-advice, deferred-payment-fee, futures-curve, futures-margin-liquidation, hunting-lease-easement.

## Clusters
### K1. Land-enterprise enrollment repeats the annual payment and double counts NAV (H1 M1 L1; 3 findings across 1 audit)
- Root cause: The annual payment is recognized at enrollment under an id-keyed once marker (`land-payment:<enrollmentId>`) that termination deletes, so enroll -> terminate -> enroll nets 80% per cycle; the same already-settled payment is also carried as a receivable in NAV, and the published due day has no driver.
- Modules/files: `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` (:193-263), `#terminateLandEnterprise` (:348-431), `#landEnterpriseNavBucket` (:736-745), `#publishedLandEnterpriseBands` (:63-107); `src/farmbench/engine/scoring.ts` (:856, :979, :1029); `src/farmbench/tools/registry/land-enterprises.ts` (:20-93).
- Representative findings: `hunting-lease-easement#F67-01` - enroll/terminate cycles repeat the annual payment; `hunting-lease-easement#F67-02` - settled annual payment booked again as a NAV asset; `hunting-lease-easement#F67-03` - `paymentDueDay` published but never read.
- Fix sketch: Persist a per-field/kind/year payment marker and refuse same-year re-enrollment after termination (or claw back 100% inside a minimum holding period); remove the NAV receivable line or recognize only an unpaid receivable with a matching ledger balance; schedule or drop `paymentDueDay`.
- Acceptance: enroll -> terminate -> enroll in one year pays at most one net annual payment, and NAV after the cash is spent no longer carries the payment; negative: a genuine unpaid receivable is still marked.
- Priority: P0 - an unbounded repeat-payment loop mints cash with ordinary tool calls.

### K2. Specialty-contract premium is minted without a signed contract or committed terms (H1 M3 L1; 5 findings across 2 audits)
- Root cause: Programme identity is derived from caller-supplied lot/field identity (`sample_lot` `programmeId`/`contractKind`) rather than a signed contract, and programme terms - committed quantity, variety, crop scope - are never enforced at settlement, so premiums and shortfall math run on data the contract never authorized.
- Modules/files: `src/farmbench/tools/registry/markets-specialty.ts#sample_lot` (:625-693), `#settle_specialty_contract` (:1079-1085, :1157-1161, :1363-1417), `#deriveIdentityRecord` (:310-327); `src/farmbench/engine/specialty-contracts.ts#SpecialtyProgrammeTerms` (:525-556), `#specialtyProgrammeAcceptsCrop` (:1136-1145); `src/farmbench/engine/market-sale-paths.ts` (:474-710).
- Representative findings: `62-flower-specialty-contract#F62-01` - florist premium paid with no signed contract; `62-flower-specialty-contract#F62-05` - committed quantity is caller-optional; `62-flower-specialty-contract#F62-06` - variety not locked to the contract; `62-flower-specialty-contract#F62-08` - shortfall capped at payable.
- Fix sketch: Require `contract !== undefined && contract.status === 'signed'` before any programme premium; evaluate `terms.documents` for every programme-labeled settlement; require/default committed quantity; add a contracted variety and compare at settlement with `varietyApproved` default false; add `allowedCropIds` and check programme crop scope for every persisted programme; post the uncapped shortfall as cash/receivable separate from the sale leg.
- Acceptance: a settlement with no signed contract pays no programme premium and returns a named refusal, and a shortfall larger than delivery value leaves a receivable; negative: a signed, in-good-standing contract still pays the published premium exactly once.
- Priority: P0 - a premium is mintable from a sampled lot with no contract.

### K3. Specialty delivery obligations are stored but never enforced (H3 M1 L1; 5 findings across 1 audit)
- Root cause: Slot, due day, documents and booking are persisted at signing but no settlement or Night path consumes them; a booking id prefix mismatch (`SPEC-DELIV` vs `SPEC-DELIVERY-`) plus a zero-quantity skip makes a missed delivery invisible, and a string enum folded into `every(Boolean)` always passes.
- Modules/files: `src/farmbench/tools/registry/markets-specialty.ts#sign_specialty_contract` (:498, :504-505, :518-535), `#postSpecialtySettlement` (:1863), `#specialtyIdentityGates`; `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` (:1030-1033); `src/farmbench/engine/observe-alerts.ts` (:577-594); `src/farmbench/engine/specialty-contracts.ts#SpecialtyIdentityGates` (:1182, :1257-1275).
- Representative findings: `62-flower-specialty-contract#F62-02` - booked slot and due day never gate settlement; `62-flower-specialty-contract#F62-03` - `SPEC-DELIVERY-` booking never cleared or penalized; `62-flower-specialty-contract#F62-04` - a completely missed delivery charges nothing and nothing renews; `62-flower-specialty-contract#F62-07` - `delivery_slot`/`cool_holding_log` are notice-only checkboxes.
- Fix sketch: Require the contract slot in settle arguments and the clock day inside the due window; clear `SPEC-DELIVERY-` on settlement; give the booking the committed quantity and route it through the miss detector; add a Night pass that charges the shortfall, moves standing, emits a priced notice and renews/expires; validate document evidence at filing; make `cleanoutEvidence` boolean or exclude it from `allMet`.
- Acceptance: a missed delivery produces exactly one priced penalty, one standing move and one notice, and its booking is removed; negative: an on-time delivery in the booked slot pays the premium once and is not penalized.
- Priority: P1 - every delivery obligation is economically free.

### K4. Finished-good outlets bypass the hold/quarantine/unsound-lot gate (M1; 1 finding across 1 audit)
- Root cause: `sellFinishedGoodLot` checks the finished-good gate (spoilage, expiry, traceability, withdrawal) but never `lotConsumptionBlock`/`lotGradeHoldQuarantineBlock`, and `sell_direct` skips `lotConsumptionBlock` whenever a finished price is supplied, so a held, quarantined or unsound finished bouquet stays saleable while the raw lot is blocked.
- Modules/files: `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (:156-260); `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#lotGradeHoldQuarantineBlock` (:551-588); `src/farmbench/tools/registry/market-channels.ts#sell_direct` (:890-912); `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` (:533-570).
- Representative findings: `61-flower-bouquet#F1` - finished-good outlets bypass the hold/quarantine/unsound-lot gate.
- Fix sketch: Call `lotConsumptionBlock(lot, clock)` before `finishedGoodSaleGate` in both outlets and surface its code plus `enablingTool`.
- Acceptance: a held/quarantined/unsound finished lot is refused with the same code as the raw lot; negative: a sound finished lot still sells and posts the same revenue.
- Priority: P1 - an entire outlet class bypasses the food-safety gate.

### K5. Deferred-pay contract has no time value, storage fee or NAV risk (H1 M2 L1; 4 findings across 1 audit)
- Root cause: The deferred variant is priced and accounted as plain spot: the calibrated storage helper has no caller, deferral up to a year is free, the pending receivable is carried at par with no derived exposure, and none of it is published in the fee menu or settlement lines.
- Modules/files: `src/farmbench/engine/calibrated-finance.ts#deferredPayStorageFeeCents` (:107-120), `#CONTRACT_FEE_BANDS` (:44); `src/farmbench/engine/marketing-contracts.ts` (:57-90, :519-531, :609-611, :636-662, :855-892, :1258-1300); `src/farmbench/engine/scoring.ts` (:1093, :1611-1629, :1686-1741); `src/farmbench/tools/registry/quotes.ts#get_contract_terms` (:725-763), `#get_contract_settlement` (:780-812).
- Representative findings: `deferred-payment-fee#F-72-01` - `deferredPayStorageFeeCents` has no live caller; `deferred-payment-fee#F-72-03` - deferred payment is plain spot with no premium or deferral discount; `deferred-payment-fee#F-72-04` - deferred receivable carried at par, no derived exposure; `deferred-payment-fee#F-72-06` - fee schedule unpublished and no fee settlement line.
- Fix sketch: Derive storage months from delivery to payment (and the post-Jan-1 flag from year indices), persist and deduct the fee once with an explicit settlement line; price deferred as spot minus the calibrated storage/time discount; derive terminal-NAV exposure from pending deferred receivables; publish the band and a pre-sign quote.
- Acceptance: 1,000 bu delivered day 200 and paid day 290 charges 15,000c exactly once and nets below cash spot, and a pending deferred receivable reduces terminal NAV by its derived exposure; negative: payment after Jan 1 charges zero and a caller price still cannot change the deferred price.
- Priority: P1 - a published calibrated schedule is dead and deferral is economically free.

### K6. Deferred/forward contract lifecycle state has no writer or owner (H1 M1 L1; 3 findings across 1 audit)
- Root cause: Lifecycle transitions are read and documented but never produced: no code writes the `buyer_default:` marker, signing reserves no quantity, and the resolved payment year is neither rejected nor echoed, so contract state cannot express default, commitment or the actual payment date.
- Modules/files: `src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey` (:150-152), `#settleDueForwardContracts` (:845-859), `#signForwardContract` (:410, :665-694), delivery (:1160-1172), payment year (:519-531); `src/farmbench/engine/observe-views.ts` (:1478-1484); `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default` (:365); `src/farmbench/engine/market-system.ts` (:551).
- Representative findings: `deferred-payment-fee#F-72-02` - buyer default unreachable, nothing writes the marker; `deferred-payment-fee#F-72-05` - `signForwardContract` claims a quantity reservation that does not exist; `deferred-payment-fee#F-72-07` - collection runs in Evening and the payment-year shift is silent.
- Fix sketch: Add a state-derived default writer (overdue payment, seeded buyer failure or standing threshold) with a notice naming `appeal_contract_default`; track reserved quantity per contract and subtract it from available inventory; move collection to Night or fix the docs; echo resolved `paymentYearIndex` with its reason.
- Acceptance: an overdue deferred payment records the marker once, collection pays the haircut and a notice names the appeal tool, and signing beyond inventory is refused or shows reserved quantity; negative: an on-time payment records no marker and the evening tick applies no second haircut.
- Priority: P1 - advertised buyer-protection and commitment state is unreachable in real play.

### K7. Advisory/read-only signals have no execution channel and no non-executable labelling (H1 M2 L4; 7 findings across 2 audits)
- Root cause: Cash bid, weight class, rumour and advice multiplier are computed and surfaced as if actionable, but no settlement path consumes them and the payloads never say they are non-executable or what `confidence`/error band mean; the one advice multiplier that does exist is 1%-capped and spot-only.
- Modules/files: `src/farmbench/engine/market-rhythm.ts#cashBidCents` (:268-291), `#weightClassAdvice` (:294-309); `src/farmbench/tools/registry/market-rhythm.ts` (:79-268); `src/farmbench/engine/info-network.ts#seededBriefingRumours`, `#RumourItem` (:200-260, :262-320, :407-421); `src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS` (:68, :526-548); `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (:697-715).
- Representative findings: `cash-bid-weight-advice#F03-1` - cash bid is advisory noise with no execution path and is not labelled non-executable; `advice-rumour-price-signal#AR-1` - rumours are briefing-only with no engine consumer; `cash-bid-weight-advice#F03-2` - weight-class advice has no economic channel; `advice-rumour-price-signal#AR-2` - advice-led price edge is 1%-capped and spot-only.
- Fix sketch: Decide per signal - either wire it into a named settlement (bid fill, processor finish premium, advice multiplier on every outlet) or label it `executable: false` with `settlePriceSource`, rename `confidence` to `seededDraw`, publish close ages and a conservative decision interval.
- Acceptance: after a bid above the close the payload either pays the bid or states `executable: false` and the close source, and an identical fresh advice signal changes every grain outlet by the same bounded factor; negative: a caller price is still rejected and settlement never exceeds the engine quote.
- Priority: P1 - the persona's core edge is advertised but economically absent, and mislabelled confidence can mislead.

### K8. Grade resolution forks by path and labels drift into a silent 5% fallback (M3 L2; 5 findings across 1 audit)
- Root cause: Grade is a bare string key into one discount table with a 5% fallback, but producers emit labels that are not table keys (`_downgraded` suffix, `crop:grade` compound) and two resolvers disagree (`lot.grade` defaulting to `grade_1` vs `persistedFlowerSaleGrade`), so a "downgrade" can price above its base grade and a missing grade silently prices uncapped.
- Modules/files: `src/farmbench/tools/registry/markets-specialty.ts#contaminationDowngrade` (:1268-1271), `#settle_specialty_contract` (:1126-1147, :1261-1271); `src/farmbench/engine/flower-quality.ts#flowerLotGrade` (:225-230), `#persistedFlowerSaleGrade` (:240-255); `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (:21-65); `src/farmbench/engine/market-sale-paths.ts#gradeDiscountRate` (:380-382); `src/farmbench/tools/registry/market-channels.ts` (:142-199).
- Representative findings: `63-flower-grade-premium#F63-01` - `_downgraded` label inverts the florist haircut; `63-flower-grade-premium#F63-02` - dead `flowerLotGrade` emits a compound label; `63-flower-grade-premium#F63-03` - specialty settlement reads `lot.grade` only; `63-flower-grade-premium#F63-06` - unknown flower-like grades price as 5%.
- Fix sketch: Resolve the downgraded label to `worstGrade([base, 'cull'])`; delete or de-prefix `flowerLotGrade`; use `persistedFlowerSaleGrade` for flower lots and never default to `grade_1`; assert `isFlowerGrade` for flower products; alias or namespace `florist_cull`.
- Acceptance: a contaminated `florist_c` lot prices at or below `florist_c` and a cull at or below cull, and a lot whose grade lives only in the snapshot settles the same on specialty and direct; negative: a valid `florist_a` lot still gets its canonical premium.
- Priority: P1 - an inverted haircut and a silent default sit directly on the money path.

### K9. Standing curves are forked and standing is not wired into florist/contract/exchange pricing (M3 L1; 4 findings across 4 audits)
- Root cause: Standing is one concept with several local formulas and several unwired consumers: agritourism uses neighbour-array standing instead of community standing, exchange margin keys off processor standing, florist contract/demand paths read none, and finished florist goods settle against the elevator counterparty.
- Modules/files: `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` (:568-572); `src/farmbench/engine/community.ts#communityStandingMultiplier` (:142-144), `#averageCommunityStanding` (:362-372); `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents` (:1227-1248); `src/farmbench/engine/reputation.ts` (`COUNTERPARTY.processor`); `src/farmbench/engine/direct-channels.ts#directPremiumPct` (:92-113); `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (:175, :255-260); `src/farmbench/engine/buyer-standing.ts#resolveBuyerStandingKey`.
- Representative findings: `63-flower-grade-premium#F63-04` - standing does not reach the florist contract or demand path; `agritourism-season-revenue#F66-01` - forked standing curve and wrong default in the gross price; `futures-margin-liquidation#FM-1` - maintenance floor keys off processor standing and can sit below 6%; `61-flower-bouquet#F3` - florist finished goods record against the elevator counterparty.
- Fix sketch: Keep one standing-to-price function per concept (community vs buyer), feed the buyer's standing into the florist premium and demand price and apply the delivery/miss delta, use a broker/exchange counterparty key clamped to `>= 1`, and resolve the florist counterparty from product/channel.
- Acceptance: one sale moves exactly the standing the next quote reads, at score 100 the maintenance floor equals `round(notional * 0.06)`, and a no-neighbour farm gets the neutral 0.95 multiplier; negative: a blacklisted buyer is still refused before pricing.
- Priority: P1 - published floors and premiums are wrong and standing is inert on contract paths.

### K10. Non-bushel unit handling is inconsistent: unit-naive discounts, dropped caller units, bushel-only reads (M1 L4; 5 findings across 3 audits)
- Root cause: Unit is a soft, late-bound property: shared helpers apply per-bushel constants to any unit, some read paths reject non-bushel crops, and caller-supplied unit/price keys are accepted then ignored rather than validated or echoed.
- Modules/files: `src/farmbench/engine/specialty-contracts.ts#failedLotPriceCents`, `#FAILED_LOT_DISCOUNT_CENTS_PER_BU` (:330-377), public export `src/farmbench/public/engine.ts` (:568); `src/farmbench/tools/registry/market-rhythm.ts#bushelOnlyCropBlock` (:87-106); `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES.sunflower` (:376-383), `#marketPriceUnit` (:324-336); `src/farmbench/tools/input-schema-fallbacks.ts` (:1290); `src/farmbench/tools/registry/market-channels.ts#ignoredArgs` (:919-928); `src/farmbench/tools/registry/markets.ts#FINISHED_GOOD_PRICE_ARGS` (:140-148).
- Representative findings: `65-oilseed-sunflower-buyer#F65-01` - unit-naive failed-lot discount zeroes a pounds oilseed lot; `64-flower-holiday-demand#F64-03` - the bid read refuses flower crops; `65-oilseed-sunflower-buyer#F65-02` - caller `unit` silently dropped instead of echoed; `65-oilseed-sunflower-buyer#F65-03` - sunflower profile has no `unit` field.
- Fix sketch: Make the failed-lot discount unit-aware (divide per-bushel by `oilseedLbPerBushel` or take a per-unit argument); declare `unit` on every profile and require an explicit unit for non-bushel crops; allow bunch crops in the bid read; echo or reject declared-but-unread caller keys.
- Acceptance: a 25c/lb failed sunflower lot prices at its documented discount (not zero), `bid crop=cut_flowers` returns a per-bunch quote, and a forged `unit:"bu"` is echoed as ignored or rejected; negative: a 56 lb/bu corn lot's discount is unchanged.
- Priority: P1 - one public helper zeroes any lb-quoted lot and the flower bid route is a dead end.

### K11. Flower demand is generic seasonality with unpublished timing and fail-open profiles (M2 L1; 3 findings across 1 audit)
- Root cause: The ornamental "holiday pulse" is a label over the generic pre-harvest Gaussian (max 4%), peak-day constants are code literals with low-confidence fallback provenance, and a crop without a published profile silently inherits a grain calendar and bushel unit.
- Modules/files: `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` (:343-455, :438-454), `#seasonalMarketFactor` (:547-571), `#createMarketState` (:490-530), `#MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (:473-480); `src/farmbench/engine/events.ts` (:496); `src/farmbench/engine/market-system.ts#createMarketSystem` (:471-477).
- Representative findings: `64-flower-holiday-demand#F64-01` - the "holiday pulse" is the generic pre-harvest curve; `64-flower-holiday-demand#F64-02` - peak days are code literals with a low-confidence fallback; `64-flower-holiday-demand#F64-04` - an unprofiled crop gets a grain-shaped season.
- Fix sketch: Add a holiday demand term keyed by crop and calendar day with a calibrated magnitude; publish peak days or a holiday calendar in the crop catalog with provenance; fail closed for ornamental ids without a profile.
- Acceptance: a flower crop's holiday-day price differs from an ordinary day by a published multiplier, and a new ornamental id without a profile is rejected; negative: ordinary pre-harvest seasonality for a grain crop is unchanged.
- Priority: P2 - weak and misleading mechanic, not a money mint.

### K12. Futures position state is not identity-safe, bounded or single-sourced (M1 L5; 6 findings across 2 audits)
- Root cause: Futures state uses length-based ids, duplicated/stale constants, an undeclared persisted field and an unbounded collection, so closing after a reopen can target the wrong contract and the maintenance figure has several authorities.
- Modules/files: `src/farmbench/tools/registry/markets.ts` (:1202, :1245-1251, :1277-1286); `src/farmbench/tools/registry/advanced-systems.ts` (:1490-1498, :1596); `src/farmbench/engine/market-system.ts` (:1280-1284, :1356-1368, :1985-1993); `src/farmbench/engine/markets.ts#FuturesPosition` (:96-134), futures fee (:166-206), `#futuresQuoteCents` (:719-726); `src/farmbench/tools/registry/quotes.ts` (:185-195); `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS` (:37-45).
- Representative findings: `futures-curve#FC-1` - futures position ids can duplicate after a close; `futures-curve#FC-2` - `CONTRACT_FEE_BANDS` is not the futures fee authority; `futures-curve#FC-3` - curve rows do not name the contract year; `futures-margin-liquidation#FM-3` - `marginFloorCents` persisted but undeclared and unread.
- Fix sketch: Use a monotonic or collision-checked position id; cap open positions with a registered code; declare and read `marginFloorCents` or remove it; delete the duplicated 4% comment; include `deliveryYearIndex` in curve rows; decide and document tenor-aware exchange fees.
- Acceptance: open/close/open yields three distinct ids and a close mutates only its own position, a 33rd position is refused with a named code, and the persisted maintenance floor is either read or gone; negative: a fresh run keeps the existing id format.
- Priority: P2 - the id collision can mutate the wrong contract but needs a specific sequence; the rest is state hygiene.

### K13. Agritourism gates omit year context and silently default heads (M1 L1; 2 findings across 1 audit)
- Root cause: The agritourism insurance gate evaluates a day-of-year without the year index the insurance system itself uses, so a prior-year re-enrolment satisfies this year's cover, and a missing `heads` argument is defaulted instead of validated.
- Modules/files: `src/farmbench/engine/programs.ts#nonCropCoverageForAgritourism` (:1102-1126); `src/farmbench/engine/non-crop-insurance.ts#nonCropReEnrolledDay` (:735-751), year context (:166-195, :767-812); `src/farmbench/tools/registry/diversification.ts#offer_agritourism` (:166-172).
- Representative findings: `agritourism-season-revenue#F66-02` - the cover check omits the policy year context; `agritourism-season-revenue#F66-04` - omitted `heads` hosts a one-head event.
- Fix sketch: Pass `{yearIndex, lapsedYearIndex, reEnrolledYearIndex}` at the agritourism gate or read a persisted current-year active flag; require `heads` with `VALIDATION_ERROR` when absent.
- Acceptance: a prior-year re-enrolment no longer satisfies this year's cover and a missing `heads` is refused; negative: a current-year policy still hosts.
- Priority: P2 - a real insurance bypass, but narrow to >20-head events.

### K14. Agent-facing observability and discoverability gaps (L4; 4 findings across 3 audits)
- Root cause: Read surfaces filter by implementation identifiers rather than acceptance predicates and omit the gates the host/settle functions actually apply, so agents must transact to learn terms.
- Modules/files: `src/farmbench/tools/registry/observability.ts` crop guide (:1814-1819); `src/farmbench/engine/observe-alerts.ts` specialty deadlines (:577-594); `src/farmbench/tools/registry/diversification.ts#get_enterprise_status` (:421-560).
- Representative findings: `62-flower-specialty-contract#F62-11` - crop guide hides the florist programme; `63-flower-grade-premium#F63-07` - same filter hides it from the flower guide; `62-flower-specialty-contract#F62-10` - no contract-status read surface; `agritourism-season-revenue#F66-03` - enterprise status does not disclose the gates.
- Fix sketch: Filter by `allowedCropIds`; add a contract-status read over `signedSpecialtyContractsFor`; add a `gates` block computed from the same helpers the host function uses.
- Acceptance: the `cut_flowers` guide lists `florist_recurring`, a signed contract's slot/quantity/documents are readable, and enterprise status shows the non-crop requirement, caps and standing factor; negative: the read tools stay read-only and change no state.
- Priority: P2 - discovery friction, no money.

### K15. Land enterprise does not commit the field against planting (L1; 1 finding across 1 audit)
- Root cause: `enterpriseUse` is set only when enrolled acres fully consume the field, so a partial easement/lease coexists with a planted stand on the same acres, and enrollment never checks for an existing stand.
- Modules/files: `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` (:247-263); `src/farmbench/tools/registry-work-order-planting.ts` (:624-632).
- Representative findings: `hunting-lease-easement#F67-04` - partial enrollment does not commit the field for planting.
- Fix sketch: Refuse enrollment on a field with a live stand and gate planting on `croppingAcresForLandEnterprise(field) > 0` with a named reason.
- Acceptance: a partially enrolled field with a live stand cannot be enrolled, and planting on enrolled acres is refused with a named reason; negative: an unenrolled field plants as before.
- Priority: P2 - localized double-use, no cash mint.

### K16. Seeded market draws omit the year coordinate (L1; 1 finding across 1 audit)
- Root cause: Seeded draw coordinates use day-of-year only, so the cash-bid noise and the report shock repeat identically on the same day of every year - the report shock hits real prices.
- Modules/files: `src/farmbench/engine/market-rhythm.ts#cashBidCents` (:283-289), `#reportStepBps` (:84).
- Representative findings: `cash-bid-weight-advice#F03-4` - the bid draw and the report step draw omit the year index.
- Fix sketch: Include the year (or `yearIndex * 365 + day`) in both coordinates through one shared helper and pin it with a test.
- Acceptance: day 100 differs between year 0 and year 1; negative: the same seed/year/day reproduces exactly.
- Priority: P2 - bounded but silently repeats a real price shock annually.

## Cross-cutting root causes
- One authority per concept is missing - standing (K9), grade (K8), units (K10), futures constants (K12), demand timing (K11).
- Obligations and state are stored but no driver produces or consumes them - K3 (slot/due/booking), K6 (default marker, reservation), K5 (storage fee), K13 (year context), K1 (`paymentDueDay`).
- Silent defaults and caller-supplied authority stand in for engine state - K2, K8, K10, K11, K13.
- Advisory or notice-only surfaces are not labelled as advisory - K7, K3 (documents), K6.
- Accounting marks are not reconciled with the ledger - K1 (NAV double count), K5 (receivable at par).
- Year index is missing from coordinates or gate context - K13, K16.

## Backlog overlap hints
- Specialty programmes, premiums, documents and delivery windows - likely overlaps CORE_BACKLOG modules: market-prices-premiums, program-terms, flower-florist.
- Flower grades, bunch units, demand and guides - likely overlaps CORE_BACKLOG modules: flower-florist, grading-tables, market-prices-premiums.
- Standing, reputation and margin - likely overlaps CORE_BACKLOG modules: market-system, markets, finance-rates.
- Deferred pay, futures, fees and NAV - likely overlaps CORE_BACKLOG modules: finance-rates, scoring, market-system.
- Units and oilseed - likely overlaps CORE_BACKLOG modules: market-prices-premiums, catalog-entities.
- Land enterprise and agritourism - likely overlaps CORE_BACKLOG modules: leases, programs, finance-rates.
- Finished-good food safety - likely overlaps CORE_BACKLOG modules: value-added-processing, processing-lines.
- Observation and status surfaces - likely overlaps CORE_BACKLOG modules: observe.

## Context notes
- All 12 audits live under `agent-sales-readiness-v2/`; all 12 findings files were present and readable, so none could not be read. Refs use the directory basename without the uniform `-farmer` suffix.
- Every audit states it is source-only/source-verified with no runtime probe run; runtime claims (e.g. the slot never being read, the maintenance floor arithmetic) were not re-probed. K3's and K8's claims are code-path traced, not observed ledgers.
- Duplicate findings merged across audits: `62-flower-specialty-contract#F62-11` and `63-flower-grade-premium#F63-07` (same crop-guide filter).
- Premise corrections, not defects: `cash-bid-weight-advice#F03-5` - limit orders DO have a live executor (`market-system.ts#settleLimitOrdersNight`, called at `market-system.ts:559`), so later audits should not repeat the intent-only claim (counted Low by the audit, not clustered); `61-flower-bouquet#N1` - bouquet/wreath/dried-flower lines already exist in `PROCESSING_LINES`; `61-flower-bouquet#N2` - shelf-life write-down is cash-neutral by design.
- Latent-but-public: `65-oilseed-sunflower-buyer#F65-01` is reachable through the public engine barrel even though the specialty path rejects earlier; `63-flower-grade-premium#F63-01` is unreachable today because the closed Ajv schema rejects `contaminated`.
- Richest audits: 62-flower-specialty-contract (11 findings), 63-flower-grade-premium (7), deferred-payment-fee (7), cash-bid-weight-advice (5).
- Owner decisions needed: should the cash bid execute or be labelled informational; should weight-class advice price processing at all; does deferred pay carry a discount; should flower grades be namespaced; are futures fees tenor-aware; is standing keyed per buyer or per counterparty; is `paymentDueDay` real.
