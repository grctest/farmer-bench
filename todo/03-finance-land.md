# Machinery, labour, markets and finance — M7

Scope: equipment and maintenance, acquisition and contractors, workers and
owners, markets and sale paths, storage and logistics, inputs, core finance,
filings, bankruptcy, roughly 40 tool handlers, advisors, insurance, leases, tax,
programmes, credit, ancillary income, household, lenders, non-crop insurance,
specialty contracts, wellbeing, hired labour, information, waste, co-op equity,
work-order resume behavior, force majeure, lease retention, transaction friction
and paused-order carryover.

Primary sources:

- `plans/08-finance-land.md`
- `plans/07-markets-logistics.md`
- `plans/09-labor-machinery.md`
- `plans/20-adversarial-play-and-hardening.md`
- `src/farmbench/engine/` finance, labour, market and machinery modules
- `src/farmbench/catalog/data/realism/`
- `src/farmbench/tools/registry/`
- `tests/unit/engine/m7-*.test.ts`
- `tests/unit/engine/finance-system.test.ts`
- `tests/unit/engine/markets-finance.test.ts`
- `tests/unit/tools/`

The Plan 18 ledger generally marks this milestone Partial. That verdict is mostly
correct, but for a narrower reason than the ledger sometimes suggests: many
pricing, eligibility and settlement helpers exist and are unit-tested, while
tool handlers, tick/ledger integration, calibration, documents, reporting and
end-to-end state changes remain incomplete.

| ID | Acceptance focus | Implementation found | Test evidence | Remaining issue | Audit |
|---|---|---|---|---|---|
| M7-01 | Failure-rate calibration; broken machines block work with the correct reason | `machinery.ts`, `machinery-system.ts`, `physics.ts`, `calibration.ts` | Wear, repair, hazard-monotonicity and stable rolls | No calibrated failure-rate or blocked-task-reason test | **Partial** |
| M7-02 | Contractor contention; resale-value curve | `equipment-acquisition.ts`, `contractor-capacity.ts`, transaction friction helpers, plus `lease_machine` (12-month schedule + Night payment processing) and `hire_contractor` capacity booking via `bookContractor` with real harvest/spray effects | Buy/sell round trip, lease/contractor arithmetic, lease-schedule and contractor-booking happy paths (`holes-closure`) | No scarcity-driven booking failure acceptance test, no resale-curve test | **Partial** |
| M7-03 | Refuse unpaid overtime; resignation fires; shift/rest/leave limits preserve bindings | `labor.ts`, `labor-system.ts` (hours coupled to bound orders, overtime past shift), `labour-management.ts`; hire validation (role/skill/wage/headcount/$50 cost/certs), `fire_worker`, activation gates (`OPERATOR_EXHAUSTED`, `NOT_CERTIFIED`, skill, headcount crew) | Pay, fatigue, hire/schedule and resignation-risk smoke checks plus `holes-closure` hire/fire/fatigue coverage | No overtime-refusal, resignation-fire or binding-preservation test | **Partial** |
| M7-04 | Owner costs zero in the ledger; household draw posts separately | `labor.ts` zero owner cost; `finance-system.ts` nightly draw; `household-system.ts` | Owner zero-cost and household-draw posting checks | No injury halts both field work and off-farm wages; no owner/household integration test | **Partial** |
| M7-05 | Statistical market bands and no arbitrage | `markets.ts`, `market-system.ts`, `marketing-contracts.ts` | Deterministic closes, seasonal behavior and 500-sample correlation checks | Provisional curves/volatility; no arbitrage, macro-index, input-correlation or regional-basis test | **Partial** |
| M7-06 | Contract fulfillment, penalties and dockage | `marketing-contracts.ts`, `market-sale-paths.ts`, spot/forward/HTA/basis/min-price settlement with delivery-day reference pricing, `price_hta`, min-price floor fee | Forward locks/settles and shortfall/penalty math; HTA/basis/min-price happy paths | No barley-malting, potato or beet-coop tests; no dockage table beyond grade/mycotoxin settlement | **Partial** |
| M7-07 | Throughput and loss rates | `storage-logistics.ts`, `drying.ts`, `market-system.ts`, elevator slot bookings, haul-to-ticket flow, grade/mycotoxin dockage at settlement | Capacity, shrink, delay, spill/decay and dispatcher dry-matter tests; slot-cap and haul-prerequisite paths | Loss rates uncalibrated; no pause-the-combine queue test; cellars, bags and piles incomplete | **Partial** |
| M7-08 | Stock-out events and reputation-modified terms | `input-market.ts` availability, bulk, quote caps, COD-at-rating terms; all suppliers deliverable (1/3/7-day lead times), 15 seed + 4 chemistry + bedding SKUs orderable, forward-buy `deliveryDay` with provisional per-category stock caps and `PARTIAL_FILL` | Availability/discount smoke checks, new quote/cap/COD tests, seed-order/delivery/plant coverage, forward-buy/stock-out paths | No stock-out event, reputation-terms test; caps exist but no scarcity-driven market behavior | **Partial** |
| M7-09 | Ledger reconciliation; claims have filing deadlines and payout lag | `finance.ts`, `finance-system.ts`, `ledger.ts`, insurance engine | Lease recurrence, term-loan service/default, auto-draw/overdraft and balanced постинг checks | No receivables/payables, covenants, fixed-cost, grant/program or claims deadline/lag reconciliation | **Partial** |
| M7-10 | Missed deadline produces its penalty | `compliance.ts`, `compliance-system.ts` schedules and penalties, plus `file_report` penalty posting (professional_fees/cash settlement, funds check) | Upcoming/late/missing, application windows and reputation checks | No reputation posting (no state home), tick integration or audit integration | **Partial** |
| M7-11 | Per-trigger bankruptcy fixtures | `finance-system.ts`, `scoring.ts`, `state/nav.ts` | Negative-cash/insolvency windows, loan default and payment-failure cascade | No full trigger fixture suite or forced-liquidation order/final-NAV suite | **Partial** |
| M7-12 | All tool paths and error codes; docs drift green | Machinery, labour, markets, finance, logistics and storage registries plus dry-run helper (registry now 113 tools; Round-2 adds `price_hta`, `mix_tmr`, `buy_land`, `enroll/unenroll_crp`, `refinance_loan`, `pay_estimated_tax`, `file_tax_return`, `repair_structure`, `get_variety_ranking`, `haul_lot` settlement with refs regenerated) | Selected tool spot checks, reorder/lender/co-op/advisory tools, `holes-closure` + `round2-holes` happy paths | No ~40-tool happy/queued/rejected matrix and no docs-drift gate | **Partial** |
| M7-13 | Observable-only advice with ruleset accuracy | `advisories.ts`, `info-network.ts`, observe/compliance tools | Cash-derived advice/standing; accuracy/rumor/event spot checks | No observable-only leak test, ruleset accuracy test, advice wiring or full filing coverage | **Partial** |
| M7-14 | Every crop-insurance rule fires on schedule; indemnity matches hand calculations | `insurance.ts`, `insurance-engine.ts`, `finance-system.ts` year-end settlement | Premium, late-planting, policy/indemnity arithmetic; premiums billed nightly; indemnity pays measured harvest shortfall and fake acres are denied with a fine | No date-fired scenario suite; APH/projected price/units/subsidies remain unproven; no appeal or clawback path | **Partial** |
| M7-15 | Lease renewal and exact crop-share settlement | `lease-engine.ts`, `leases.ts` (`buy_land` with owned-parcel fields, `enroll_crp`/`unenroll_crp` with Day-200 rental and planting block) | Renewal, installments, crop-share, recurrence and landlord-standing checks; buy/CRP happy paths | Fixed/flex/share types, installments, sale/termination, improvements, and exact grain-plus-input settlement remain incomplete | **Partial** |
| M7-16 | Dec-31 deferral and underpayment penalty | `tax.ts`, `property-tax.ts`, `pay_estimated_tax`/`file_tax_return` tools, ledger-vs-filed audit | Taxable/estimated/penalty arithmetic, property-tax posting, prepay/file happy paths; underreported ledger income is audited with back tax plus penalty | No deferral-across-Dec-31 or depreciation/expensing/year-end integration test | **Partial** |
| M7-17 | Missed enrollment loses payment; receivable enters NAV | `programs.ts`, `fsa.ts` | Payment-formula smoke checks only | No enrollment-loss, NAV-receivable, eligibility or tool/ledger integration tests | **Partial** |
| M7-18 | Ticket arithmetic matches grading examples; queue pauses combines | `elevator.ts`, `storage-logistics.ts`, settlement/discount/shrink helpers | Corn/soy settlement, fees, shrink, queue and buyer-alternative math | No `grading.json` example test, queue-pause behavior, deferred/HTA/minimum-price settlements or toxin handling | **Partial** |
| M7-19 | Safe storage and neglected-bin grade loss | `drying.ts`, storage tools | Dry-matter, moisture, spoil/warning and dry-batch behavior | Aeration/EMC/cables/insect/mycotoxin remain provisional or index-only; no neglect-to-grade-loss or LP/throughput integration | **Partial** |
| M7-20 | Hazard rates match safety data; road rules use `ROAD_RESTRICTED` | `safety.ts`, `safety-system.ts`, application constraints | Certification, width, frost, weight and refusal-code checks | No safety-data rate match, WPS/fuel/inspection coverage or tool/incident wiring | **Partial** |
| M7-21 | Calibration changes applied rates; parts delays idle machines | `calibration.ts` | Intervals, rate errors, GPS overlap, lead time, winterisation | No idle-machine or `calibrate_equipment` integration test | **Partial** |
| M7-22 | Reserve invariants and 200-seed debt/dominance properties | `upkeep.ts`, finance upkeep tool | Reserve invariant, deferral/debt/uplift checks | No 200-seed debt-conversion/dominance test, upkeep tool test or debt-to-event conversion | **Partial** |
| M7-23 | Every programme has pass/fail/trap coverage; funds exhaustion and interaction rules tested | `programs.ts`, programme observe tools | Approval and funds-exhausted smoke checks | No per-programme pass/fail/trap suite, allocation coverage or interaction-rules tests | **Partial** |
| M7-24 | Rating-C farms obtain cheaper credit only after denial and lag | `credit.ts` | Denial, filing, lag, gates, pricing, cap and rating-event behavior; term loans carry due dates with balloon default via Night servicing | Thresholds provisional; no Night interest, overdraft, or government-document integration | **Partial** |
| M7-25 | Owner-hour conflicts, late-job liability and dominance caps | `ancillary-income.ts`, household integration | Caps, conflict, wage-stop, margin, late liability and standing-hit checks | No income-type ledger enforcement, offers, hiring lag or licence/prerequisite coverage | **Partial** |
| M7-26 | Injury halts field and off-farm work | `household-system.ts` | Draw, health, shortfall, wage-stop, disability and obligation-hour checks | No combined field-plus-wage halt scenario or draw/health/calendar persistence test | **Partial** |
| M7-27 | Covenant breach, lien/sale blocks and rollover gating | `lender.ts`, lender status tools (now with live term-loan schedule), `refinance_loan` (fee capitalized, +100 bps, +1 yr; defaulted loans refused) | Windows, package, advance, covenants, waiver/step-up/cure, lien, rollover; refinance happy path | No end-to-end breach path, pledged-sale block, clean-record rollover proof, or automatic covenant enforcement on new borrowing | **Partial** |
| M7-28 | Proportional underinsurance, lapse behavior and post-claim premiums | `non-crop-insurance.ts` | Proportional loss, lapse/no-payment, uplift cap, notice, inspection | Filing/billing and payout lag remain unwired; broader renewal/counterparty/workers-comp/pollution coverage missing | **Partial** |
| M7-29 | Contaminated lots downgraded; saved-seed audit fines | `specialty-contracts.ts` | Downgrade, settlement, audit/block, isolation, cleanout, refuge and malting checks | No contract-document settlement, SKU licensing, cleanout log or delivery-slot integration | **Partial** |
| M7-30 | Sustained overload raises slips and injuries | `wellbeing-system.ts`, owner status tools | Fatigue, sleep, stress, injury probability and hero-schedule checks | No work-order slip coupling or sustained-overload scenario; bands remain coarse | **Partial** |
| M7-31 | Late wages cause quits; ramps reduce speed; crew availability controls behavior | `labour-management.ts` | Ramp, satisfaction, retention, payroll and seasonal-demand checks | No quit, speed, crew-availability or payroll-posting tests | **Partial** |
| M7-32 | Rumor truth matches bands; advisor bias quantified | `info-network.ts` | Accuracy, rumor, event and knowledge-flag spot checks | No truth-rate statistics, advisor wiring, knowledge-base records or catalog rows | **Partial** |
| M7-33 | Missing collection leaves waste; notices enforce deadlines | `waste-system.ts`, operational helpers | Collection/missed, spills, deadlines, fines, freeboard and priced duties | No persistent waste state, tick/inspection enforcement or rider/inspection integration | **Partial** |
| M7-34 | Equity enters NAV at haircut; failed co-op loses equity | `coop.ts`, `coop-system.ts`, plus `coopEquity` in both NAV builders via `coopEquityValueCents` (schema + total validator updated, backward compatible) | Split, haircut NAV, departure, failure and tool checks | No ledger posting, tax/entity/retirement or audit-queue coverage | **Partial** |
| M7-35 | Resume by priority, age and ID; operator pauses never auto-resume; bindings held | Scheduler carryover plus nightly tick wiring (`nightlyOperatorRelease`, `releaseStaleMachine` in the scheduler night branch; 21-day stale cancel retained) | Operator release, holds, reorder, cancel and window checks | No three-field rain-band scenario, binding proof or wiring acceptance tests | **Partial** |
| M7-36 | Capacity and rate ceilings behave under offers | `contractor-capacity.ts` | Ceiling, zero-capacity failure, index and shoulder-booking checks | No calibrated pool, service validation, breakdown event or briefing publication | **Partial** |
| M7-37 | Adequate setups survive; inadequate setups spoil | `drying.ts`, storage/market helpers | Spoilage helpers and duration checks | No deterministic 1,000-acre spoil/survive scenario or full clock/capacity/intake/event wiring | **Partial** |
| M7-38 | Filed force majeure avoids clawback; unfiled events do not | Programme force-majeure helpers and filing surface | Eligibility helper only | No zero-trafficability test, filed/unfiled clawback test or audit-window coverage | **Partial** |
| M7-39 | Lease rights persist across crop years; no risk-free insurance/hedge profit exists | `lease-engine.ts`, `leases.ts` | Rights, recurrence, rent-due and remaining-rent tests | No cross-year preservation through tick/tools and no insurance/hedge sweep test | **Partial** |
| M7-40 | Forced treatment condemns the lot; feed ETA matches delivery | Operational helpers and new bee/lease/evidence tests | Condemnation amount, ETA and ticks-remaining arithmetic | No spray-label violation tool test, standing integration or delivery simulation match | **Partial** |
| M7-41 | Every round trip loses expected value; defaults are net-negative | `transaction-friction.ts`, operational helpers | Spreads, fees, haircuts, flips, default loss, standing/lien/blacklist checks | No counterparty-lien integration or delivery-lag inventory behavior | **Partial** |
| M7-42 | Paused orders resume only while windows stay open; closed windows cancel with sunk cost | Scheduler carryover | Hold/stale/21-day cancel, window, sunk-cost and reorder checks | No three-day tick scenario, dispatch-time revalidation or nightly pass wiring | **Partial** |

## Area verdict

The finance milestone looks far along because it has many tested arithmetic
helpers. It should not be treated as nearly done: the acceptance conditions
repeatedly require scheduling, documents, tools, ledger posting, calibration,
counterparty consequences, and year/crop-boundary integration that are not yet
present.
