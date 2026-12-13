# Findings and fixes - 30 elevator settlement ticket farmer

Severity-ranked, source-verified findings for the elevator settlement loop. **No runtime probe was run in this batch**; every finding is either a file/symbol chain or a checked-in artifact. See [verification.md](verification.md).

Counts: **3 High, 9 Medium, 6 Low, 0 Critical.**

---

## High

### F30-01 - Grade-ladder "downgrade" can raise the price of a badly graded lot

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `BIN_GRADE_LADDER` is `['US No. 1','US No. 2','US No. 3','sample']` and `binGradeAfterMixing` returns `'sample'` whenever the current grade is not in that array (`src/farmbench/engine/elevator.ts:839-869`). The result is used at `src/farmbench/tools/registry/logistics.ts:1739` (and `:1740-1750` for inspection) and is passed as the pricing grade to `settledLotPriceCents` (`:1754-1791`), which applies `qualityAdjustedPriceCents` (`src/farmbench/engine/market-sale-paths.ts:398-406`). The Night pass persists the same result on the lot (`src/farmbench/engine/market-system.ts:714-727`, `:748-757`).
- **Why it matters:** the canonical table gives `heat_damaged` 30%, `smoke_damaged` 35%, `sprout_damaged` 25%, `C` 28% and `processing` 60% haircuts, while `sample` is 15% (`src/farmbench/engine/grade-discounts.ts:21-65`). A "downgrade" from any of those to `sample` raises the quote (e.g. `processing`: 0.40x -> 0.85x market, 2.1x). A moisture spread > 2 points or a revealed inspection defect triggers it.
- **Exact fix:** make the ladder monotone by discount - compute `GRADE_DISCOUNTS[candidate] ?? DEFAULT_GRADE_DISCOUNT` for the current grade and only step when the next grade's discount is strictly greater (or sort the canonical table by discount and step to the next worse entry). Apply the same rule in `settlementGradeAfterStorage`.
- **Positive regression:** a `heat_damaged` lot with a 3-point bin spread settles at a price no higher than the segregated lot.
- **Negative regression:** a US No. 1 lot with a > 5 point spread still prices at `sample`.

### F30-02 - `sample`-grade lots fail ticket reconciliation once buyer standing is non-neutral

- **Evidence class:** source-verified (live-caller chain plus published arithmetic).
- **Evidence:** `sellSpotLot` ignores the caller price and uses `spotQuoteForLot` whenever `effectiveGradeForLot(lot) === 'sample'` (`src/farmbench/engine/markets.ts:1031-1038`; quote at `:852-937`). The settle ticket is built from `priceBeforeCertification`, which already includes `applyReputationTermsToSettlement` (`src/farmbench/tools/registry/logistics.ts:1808-1811`, `:1881-1907`). `settledLotPriceCents` also applies `reputationPriceMultiplier` from the same score (`market-sale-paths.ts:614-628`). The reconciliation then compares the ticket net with posted cash and returns `SETTLEMENT_RECONCILIATION_FAILED` with the unchanged state on any variance (`logistics.ts:1988-2007`).
- **Why it matters:** with market 500 c/bu, `sample` grade and score 51: cash price = `round(425 × 1.001) = 425`; ticket price = `round(425 × 1.001 × 1.002) = 426`. The ticket nets 1 c/bu more than cash, so the lot can never settle on the elevator path after the first sale to that buyer (standing returns to 50 only by exact coincidence). Barley adds a moisture dock that `spotQuoteForLot` does not apply, widening the gap. The lot is not lost (it can go through `sell_spot`), but the elevator ticket path is dead for it.
- **Exact fix:** make ticket and cash share one price. Either pass the ticket's `priceCentsPerBu` into `sellSpotLot` as `authoritativePriceCentsPerUnit`, or have the `sample` override in `sellSpotLot` return the same price the ticket used, or reconcile against `sale.grossRevenueCents` rather than the raw quote. Do not relax the reconciliation guard.
- **Positive regression:** a `sample`-grade lot settles `OK` with score 60 and the ticket net equals the cash delta.
- **Negative regression:** a deliberately perturbed ticket still returns `SETTLEMENT_RECONCILIATION_FAILED` with unchanged state.

### F30-03 - Reputation is applied twice on the elevator settlement price

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `settledLotPriceCents({ counterpartyScore: buyerScore, ... })` multiplies by `reputationPriceMultiplier` (`src/farmbench/engine/market-sale-paths.ts:614-628`, `:703`; passed at `src/farmbench/tools/registry/logistics.ts:1785`). Immediately afterwards `applyReputationTermsToSettlement(flooredPriceCentsPerUnit, buyerScore)` multiplies by `reputationTermsMultiplier` (`logistics.ts:1808-1811`; `src/farmbench/engine/elevator.ts:1312-1323`; `src/farmbench/engine/reputation.ts:109-117`). At score 60 that is 1.01 x 1.02; at score 85, 1.035 x 1.07.
- **Why it matters:** `lat.md/finance.md` line 83 says reputation is applied once per ticket. Other outlets apply `settledLotPriceCents` once and stop (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:626-779`). The elevator therefore pays a different price for the same lot and same standing than every other crop outlet, in either direction, and the second factor is not a dock or a grade.
- **Exact fix:** remove one stage - pass no `counterpartyScore` to `settledLotPriceCents` and keep `applyReputationTermsToSettlement`, or delete the latter and rely on the canonical lot price. Document the single chosen multiplier.
- **Positive regression:** the elevator's per-unit price equals the canonical lot quote times exactly one published standing factor.
- **Negative regression:** caller-supplied basis/premium/price remain ignored and echoed.

---

## Medium

### F30-04 - Bin-mixing dockage helper is dead and the observation preview mirrors it

- **Evidence class:** source-verified (reference scan).
- **Evidence:** `binMixingDockageCents` (`src/farmbench/engine/elevator.ts:371-388`) has no caller in `src/` outside its definition; the only mention is a comment in `src/farmbench/engine/observe-views-slices.ts:279`. `SettlementTicketInput.mixingDockageCents` (`elevator.ts:894`) and the `bin_mixing_dockage` line (`elevator.ts:957`) are never supplied - the live input at `src/farmbench/tools/registry/logistics.ts:1971-1981` has no mixing field. `elevatorDockagePreview` (`observe-views-slices.ts:281-331`) publishes `binMixingDockagePct` from that dead formula and feeds it into observation (`src/farmbench/engine/observe-views.ts:903`, `:942-945`).
- **Why it matters:** the agent is shown a dockage that settlement cannot charge. The real mixing effect is a grade step, so the preview and the ticket disagree about both the amount and the mechanism.
- **Exact fix:** either pass `mixingDockageCents: binMixingDockageCents(...)` for the same spread into the settlement input, or delete the helper, the ticket field/line and the preview field and document grade-stepping as the only mixing price. If kept, derive the preview from the same function the ticket uses.
- **Positive regression:** a bin with a > 2 point spread shows a `bin_mixing_dockage` line and pays less than a segregated lot.
- **Negative regression:** a single-lot bin pays no mixing dockage.

### F30-05 - Bin-mixing provenance differs between Night and settlement and can step twice

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** Night computes the spread per `storageStructureId` (`src/farmbench/engine/market-system.ts:600-652`) - every received lot shares the virtual id `'elevator'` (`src/farmbench/engine/state/invariants.ts:683`) - then persists one ladder step (`market-system.ts:714-727`, `:748-757`). Settlement computes the spread per `originStructureId` across live inventory (`src/farmbench/tools/registry/logistics.ts:1679-1710`) and steps again (`:1739`).
- **Why it matters:** a 2-5 point spread can move US No. 1 -> US No. 2 at Night and -> US No. 3 at settlement. Different lots in the same physical elevator but from different farm bins are treated as mixed at Night and not at settlement (and vice versa). Once a mate lot is sold, the origin spread collapses to zero and the downgrade disappears.
- **Exact fix:** use one provenance scope in both passes; consume the persisted Night grade instead of re-stepping; persist the mixing spread on the received lot at haul completion so it does not depend on live mates.
- **Positive regression:** a mixed bin's settlement grade equals the persisted Night grade (no second step).
- **Negative regression:** a clean bin's grade is unchanged by both passes.

### F30-06 - Malting premium is decided on the pre-downgrade lot grade

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** after inspection/mixing produce `effectiveGrade`, the malting branch tests `lot.grade === 'malting' || lot.grade === 'feed'` and sets `specsMet` from `lot.grade === 'malting'`, `fusariumRejected` and DON (`src/farmbench/tools/registry/logistics.ts:1821-1846`). It then reprices `price` upward through `maltingBarleySettlementCents` (`src/farmbench/engine/specialty-contracts.ts:500-522`).
- **Why it matters:** a malting lot stepped to `sample` by bin mixing or a revealed defect still receives the malting premium on top of the `sample`-floored base. The downgrade is not consumed by the spec decision, so the ticket can pay more than the grade justifies.
- **Exact fix:** resolve malting specs from the post-inspection/post-mixing grade (`effectiveGrade === 'malting'`) and record the downgrade reason when the premium is withheld; or refuse the malting branch when `effectiveGrade` was downgraded.
- **Positive regression:** a malting lot with a revealed defect or a mixed bin does not receive the malting premium.
- **Negative regression:** a clean in-spec malting lot still receives it.

### F30-07 - Ticket `grade_discount` is a residual and the canonical helper is display-only

- **Evidence class:** source-verified (live-caller chain plus published arithmetic).
- **Evidence:** `gradeDiscountCents` on the ticket is `ticketGross - ticketShrink - round(paidQuantity × priceBeforeCertification)` (`src/farmbench/tools/registry/logistics.ts:1885-1894`). `canonicalGradeHaircutCents` from `gradeDiscountFromPriceCents` is only returned in data (`:1876-1880`, `:2102`). Payable pricing uses `qualityAdjustedPriceCents` (`src/farmbench/engine/market-sale-paths.ts:398-406`). Rounding example with published constants: 537 c/bu, US No. 3, 333 bu -> canonical 8,941 c vs embedded 8,991 c.
- **Why it matters:** the ticket line is zero whenever `priceBeforeCertification >= market`, even when a real grade haircut was applied, and it absorbs reputation/malting/certification effects otherwise. `lat.md/marketing-channels.md` (`Elevator and freight`) calls `gradeDiscountFromPriceCents` the live grade discount, which the code does not support. An agent reconciling grade cannot.
- **Exact fix:** itemise the ticket into `market_gross`, `grade_discount` (canonical rate on the same per-unit price), `reputation_adjustment`, `malting_premium`, `certification_premium` and `lot_value_cap`, summing to net; or rename the residual to `price_reconciliation`. Correct the lat doc to name `qualityAdjustedPriceCents` as the payable authority.
- **Positive regression:** for a plain US No. 2 lot with neutral standing the grade line equals `canonicalGradeHaircutCents` exactly.
- **Negative regression:** a premium buyer's ticket still reconciles to cash and shows a separate premium line, not a zero grade line.

### F30-08 - Declared ticket lines have no live producer

- **Evidence class:** source-verified (live-caller chain plus reference scan).
- **Evidence:** `handlingCents`, `freightCents`, `mixingDockageCents` and `mycotoxinDockageCents` are declared (`src/farmbench/engine/elevator.ts:894-901`) and printed (`:954-962`), but the settle input (`src/farmbench/tools/registry/logistics.ts:1971-1981`) supplies none. `handlingFeeCents` (`elevator.ts:67-78`) has no caller; `applyHaulWorkOrder` computes the fee inline (`src/farmbench/engine/crop-haul.ts:103-105`, posted `:563-572`), and freight posts at `logistics.ts:1238-1254`. `lat.md/finance.md` line 83 says tickets carry handling-fee and freight lines.
- **Why it matters:** the ticket cannot show the full-loop economics, and four published line labels are permanently empty. The "single helper" claim for handling is false even though the constant currently matches.
- **Exact fix:** populate the lines from the haul work order (and keep them out of the settlement cash reconciliation), or delete the unused fields/lines; route the haul fee through `handlingFeeCents`; correct the lat doc.
- **Positive regression:** a settled haul's ticket shows handling and freight as informational lines that are not double-posted.
- **Negative regression:** ticket net still equals settlement cash.

### F30-09 - Queue idle cost cannot post on a successful settlement

- **Evidence class:** source-verified (live-caller chain plus arithmetic).
- **Evidence:** `elevatorQueueThroughput` yields a positive wait only when `queuedBu > unloadingRateBuPerHour × operatingHoursPerDay` (500 × 10 = 5,000 bu; `src/farmbench/engine/elevator.ts:579-616`). In that case `acceptedOfferedBu` is 0, so `deferredOfferedBu > 0` and `settle_elevator` returns `DELIVERY_DEFERRED` before any posting (`src/farmbench/tools/registry/logistics.ts:1618-1632`). The queue posting at `:1946-1966` and the `queue_idle` ticket line at `:1980` are unreachable; `get_elevator_matrix` can display a non-zero idle cost (`:876-889`).
- **Why it matters:** a quoted cost line and a ledger path are dead, and the matrix can show a cost the settlement refuses to charge.
- **Exact fix:** if waiting is meant to cost money, post the idle cost for the waiting hours even when the load is deferred; if not, remove the posting and the line and show zero in the matrix.
- **Positive regression:** the queue cost on the ticket equals the matrix preview for the same state.
- **Negative regression:** a deferred load still returns `DELIVERY_DEFERRED` without settling grain.

### F30-10 - `get_elevator_matrix` ticket is not a settlement preview

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** the matrix builds `buildSettlementTicket` with `price = realized`, `dryingFeeCents = chosen.dryingCents`, `gradeDiscountCents = chosen.discountCents` and `queueCostCents` (`src/farmbench/tools/registry/logistics.ts:882-890`). `ElevatorBuyerOffer.discountCents` is the **moisture** discount that settlement explicitly does not charge (`src/farmbench/engine/elevator.ts:546-550`, `:636-639`, `:665-667`). The matrix also omits scale shrink, inspection reveal, bin-mixing steps and grade-adjusted pricing, and it uses the catalog drying-rate midpoint (`logistics.ts:474-478`) while settlement hardcodes 8 c/bu/point (`:1655`).
- **Why it matters:** an agent comparing `settlementCents` from the matrix with the actual ticket sees differences from a deduction that will not be charged and from a drying rate that will not be used. A wet or unsaleable lot can also be quoted because the matrix does not run `assertLotSaleable`.
- **Exact fix:** build the preview with the same functions as settlement (`elevatorScaleShrink`, `settlementGradeAfterStorage`, `inspectionDefectReveal`, `elevatorDryingFeeCents` with the catalog rate, the shared sale gate), and label any remaining estimate explicitly.
- **Positive regression:** for a dry, clean lot at neutral standing the matrix `settlementCents` equals the settle ticket net.
- **Negative regression:** a wet lot above the severe gate is refused by the matrix, not quoted.

### F30-11 - Buyer standing is split across `elevator`, `spot_elevator` and raw delivery standing

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** settlement reads `getBuyerStanding(state, dest)` where `dest` is the ranked channel id for a ranked haul (for example `spot_elevator`), or the literal `elevator` for a plain `schedule_delivery` default (`src/farmbench/tools/registry/logistics.ts:1545-1566`), and records sales under the same id (`:1945`). `spotQuoteForLot` prices with `getReputationScore(state, COUNTERPARTY.elevator)` (`src/farmbench/engine/markets.ts:852-875`), and `buyerStandingKey` only folds `'elevator-staff'` into `'elevator'` (`src/farmbench/engine/buyer-standing.ts:33-37`). `rankHaulDestinations` reads the raw `counterpartyStanding` for basis (`logistics.ts:362-391`), while `getBuyerStanding` blends reputation and delivery standing (`buyer-standing.ts:104-155`).
- **Why it matters:** real elevator sales through `spot_elevator` do not move the `elevator` standing that prices the next sale or the negotiation contact, and the same settlement uses three different standing values. It also feeds F30-02.
- **Exact fix:** resolve one standing key for the elevator channel (for example map `spot_elevator` to `COUNTERPARTY.elevator`) and use it in quote, ranking, block, record and negotiation; pass the buyer id into `spotQuoteForLot` instead of hardcoding `elevator`.
- **Positive regression:** one sale moves exactly the standing used by the next quote for the same buyer.
- **Negative regression:** a blacklisted buyer is still refused before any price.

### F30-12 - Observation throws on ornamental lots (cross-cutting)

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `buildSalesObservationSlices` maps every saleable lot and calls `spotQuoteForLot(state, lot.id)` without `allowOrnamental` (`src/farmbench/engine/observe-views.ts:868-902`). `spotQuoteForLot` throws through `bushelOnlyLotBlock` for flower lots (`src/farmbench/engine/markets.ts:867-870`; `src/farmbench/engine/market-sale-paths.ts:283-304`; `src/farmbench/engine/flower-contract.ts:67-82`). `buildObservationTail` has no catch (`observe-views.ts:4680`). Flower harvest does create bunch lots in inventory (`src/farmbench/engine/crop-completion.ts:1540`).
- **Why it matters:** after a flower harvest, once a flower lot is among the first four saleable lots, every `get_observation` call fails, which also hides all elevator orientation for the rest of the run.
- **Exact fix:** pass `allowOrnamental: true` for ornamental lots or skip them with a redirect to `sell_direct_channel`, and add a regression with a flower lot whose id sorts first.
- **Positive regression:** observation succeeds with a flower lot in inventory and still shows the grain sales slice.
- **Negative regression:** a bushel-only outlet still refuses the flower lot.

---

## Low

### F30-13 - `elevatorSettlementCents` is legacy and disagrees with the live ticket

- **Evidence class:** source-verified (authority map plus reference scan).
- **Evidence:** `src/farmbench/validity/authority-map.ts:37-44` records `advisory-no-caller`; the numeric overload ignores shrink, handling, freight, queue, certification and reputation (`src/farmbench/engine/elevator.ts:295-310`); the object overload delegates to the ticket. The no-lot settle preview is a third formula without the `max(0, ...)` clamp (`src/farmbench/tools/registry/logistics.ts:1424-1439`).
- **Why it matters:** an agent calling the numeric form gets a total that cannot match a real ticket, while the docs name the function as a settlement anchor.
- **Exact fix:** deprecate or remove the numeric overload; have the no-lot preview call the same function and label itself a calculator.
- **Positive regression:** the object overload equals `buildSettlementTicket(...).netCents`.
- **Negative regression:** neither overload posts cash or moves inventory.

### F30-14 - Published elevator helpers with no caller

- **Evidence class:** source-verified (single-pass reference scan of `src/**/*.ts`, excluding the defining file and public barrels).
- **Evidence:** zero non-barrel references for `elevatorSettlementWithReputation` (`elevator.ts:1325-1352`), `selectElevatorBuyer` (`:702-717`), `storageCarryVsSpot` (`:1045-1096`), `ticketGradeDiscountCents` (`:1181-1200`), `handlingFeeCents` (`:67-78`), `buyerDispositionForMoisture` (`:515-516`) and `severeMoistureDisposition` (`:513-514`).
- **Why it matters:** published helpers advertise behaviour no path implements; `handlingFeeCents` in particular is documented as the single handling authority (see F30-08).
- **Exact fix:** delete them or wire them into the documented path; keep aliases only if a public API compatibility gate requires them.
- **Positive regression:** every exported elevator helper named in `lat.md` has a live caller or an explicit advisory classification in `authority-map.ts`.
- **Negative regression:** removing dead exports does not change `lat check` or the public barrel gate (verify with the public API manifest).

### F30-15 - `inspect` is echoed as ignored but controls disclosure

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `ignoredArgs` includes `inspect` whenever supplied (`src/farmbench/tools/registry/logistics.ts:2093`), while `inspect === true` is one of the conditions that returns the inspection detail (`:2124-2131`). The description documents it (`:1419`).
- **Why it matters:** the echo contract says the value was discarded when it was not.
- **Exact fix:** remove it from `ignoredArgs` and document it as a disclosure flag, or remove the flag and always disclose.
- **Positive regression:** the result reports exactly the arguments that had no effect.
- **Negative regression:** the seeded draw outcome is still not exposed when not revealed.

### F30-16 - Provider schemas omit handler arguments

- **Evidence class:** source-verified (schema construction chain).
- **Evidence:** `fallbackArgKeysFor` plus read-tool narrowing (`src/farmbench/tools/registry.ts:313-344`; `src/farmbench/tools/input-schema-fallbacks.ts:1411-1430`). `quote_elevator_inspection` has no generated per-tool entry, so the handler's `quantityBu` (`logistics.ts:2256-2259`) is not expressible; `get_elevator_matrix` drops the handler's `bushels` spelling (`logistics.ts:822-824`).
- **Why it matters:** partial-lot inspection quotes and one documented quantity spelling are unreachable from a native tool call and return `VALIDATION_ERROR` at the boundary.
- **Exact fix:** add the keys to the per-tool fallback table (or hand-write the two schemas) to match the handler reads.
- **Positive regression:** a native call with `quantityBu` on `quote_elevator_inspection` validates.
- **Negative regression:** unknown keys still fail closed with `additionalProperties: false`.

### F30-17 - Partial haul completion removes a delivery booking it did not consume

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `haul_load` reduces the booked delivery by the hauled bushels (`src/farmbench/tools/registry/logistics.ts:1155-1176`). `applyHaulWorkOrder` then removes the first delivery row for that destination with quantity within `1e-6` of the hauled bushels (`src/farmbench/engine/crop-haul.ts:675-705`).
- **Why it matters:** a 200 bu booking with a 100 bu haul leaves a 100 bu row that matches and is deleted, silently releasing the rest of the reservation and the missed-window penalty that would have priced the unhauled grain.
- **Exact fix:** persist the consumed booking id on the haul work order and remove exactly that id at completion; never match by destination and quantity.
- **Positive regression:** a partial haul leaves the remainder booked and it is still priced when missed.
- **Negative regression:** a full haul still clears the booking and avoids the miss penalty.

### F30-18 - No 365-day script covers the elevator settlement loop

- **Evidence class:** source-verified (checked-in artifact plus script source).
- **Evidence:** `docs/reference/scripted-year-baseline.json` is a 365-day seed-1 scripted run, but its crop sale path is `sell_spot` with `scheduleHaul: true` (`src/farmbench/runner/scripted.ts:829-834`). The only `settle_elevator` evidence is the synthetic `grade_moisture_settlement` mechanic scenario (`scripted.ts:1199-1201`), recorded `OK` with `targetValueFlowCents: 43691`, `ledgerBalanced: true`, `profitCents: -6296`.
- **Why it matters:** the prompt's 365-day end-to-end claim has no regression protecting it; a change to haul completion, booking, elevator storage ids or ticket math could break the loop without a failing reference.
- **Exact fix:** add a scripted book -> haul -> settle sequence to the reference year (or a dedicated 365-day sales script) with a persisted ticket receipt assertion.
- **Positive regression:** the reference artifact records at least one `settle_elevator OK` reached through a real haul, with cash delta equal to the ticket net.
- **Negative regression:** the existing `grade_moisture_settlement` scenario stays unchanged.
