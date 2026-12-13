# Partial plan of attack - Scenario personas: business

> Scope: the 31 partially-supported scenario-persona reports grouped because they share the business-management loop - hire and pay people, keep the books and the lender happy, price and deliver product, file the papers - across the Finance, Marketing, People, Records, Land and Equipment desks. Parent plan: `PLAN_OF_ATTACK.md`.

## Wave status (2026-12-13)

- **Delivered in the wave run** (per the wave report): typed infrastructure/farm-plan/negotiation/custom-hire/land-enterprise slices, desk KPI chrome, inbox receipt with state hash/NAV/entity refs.
- **Still open in this area**: `scenario-prompts/81-pasture-grazing-lease-farmer.md` (Not supported); `88-hands-off-delegator-farmer.md` (Needs core work - auto-verify projection).
- **Verified state:** the ledger now reads 697 partially supported, 28 not supported, 13 needs core work, 0 fully supported, so this doc's remaining items are still live.

## Why these belong together

These personas are not one feature; they are the same player loop with a different hat: read a business state, decide under money risk, act through a desk, and reconcile the result. The same five surfaces repeat in all 31 reports - a typed desk slice that exists in the engine but is never projected, a desk that is a record browser instead of a decision board, a missing pre-commit preview, a missing settlement receipt, and an obligation with no verb. Fixing the spine once serves a lender persona, a marketer and a crew foreman together.

## Reports covered (31)

- **Finance/risk (8):** `scenario-prompts/114-reputation-as-collateral-farmer.md`, `scenario-prompts/115-non-crop-asset-insurance-farmer.md`, `scenario-prompts/15-adaptive-strategy-switching-farmer.md`, `scenario-prompts/16-risk-first-insurance-farmer.md`, `scenario-prompts/21-coop-hedging-farmer.md`, `scenario-prompts/34-liquidity-manager-farmer.md`, `scenario-prompts/43-lender-covenant-collateral-farmer.md`, `scenario-prompts/51-tax-aware-farmer.md`
- **Marketing/contracts (9):** `scenario-prompts/10-value-added-direct-marketing-farmer.md`, `scenario-prompts/108-negotiated-sale-and-lease-marketer-farmer.md`, `scenario-prompts/20-pure-tenant-farmer.md`, `scenario-prompts/25-identity-preserved-contract-grain-farmer.md`, `scenario-prompts/30-elevator-matrix-farmer.md`, `scenario-prompts/35-contract-derivatives-marketer-farmer.md`, `scenario-prompts/44-price-forecast-marketer-farmer.md`, `scenario-prompts/73-processing-auction-market-farmer.md`, `scenario-prompts/78-conservation-lease-farmer.md`
- **People/records (8):** `scenario-prompts/05-large-crew-multi-foreman-farmer.md`, `scenario-prompts/38-records-logbook-farmer.md`, `scenario-prompts/55-crew-development-farmer.md`, `scenario-prompts/83-labor-compliance-farmer.md`, `scenario-prompts/85-spray-ticket-writer-farmer.md`, `scenario-prompts/86-verification-ready-farmer.md`, `scenario-prompts/87-seasonal-hiring-farmer.md`, `scenario-prompts/91-acreage-report-spot-check-farmer.md`
- **Infrastructure/services (6):** `scenario-prompts/18-diversified-ancillary-income-farmer.md`, `scenario-prompts/26-custom-hire-operator-farmer.md`, `scenario-prompts/39-resilient-power-automation-farmer.md`, `scenario-prompts/45-maintenance-shop-farmer.md`, `scenario-prompts/53-biosecurity-disease-farmer.md`, `scenario-prompts/82-fuel-logistics-farmer.md`

## What each cluster needs from Guided and Manual

- **Finance/risk.** Guided: a solvency header, one decision card per risk (lender, insurance, tax, plan pivot) with the worst case in a sentence and a single verb; Manual: the same card with every covenant, policy, return field and basis editable; never an unlabeled number.
- **Marketing/contracts.** Guided: compare offers and outlets, then one confirm with a preview; Manual: the full contract book, option chain and negotiation transcript; every settlement ends in a reconciling receipt.
- **People/records.** Guided: Review and filings lead when they have items, with approval and withholding stated before confirming; Manual: the roster, org tree and evidence browser as reference; the same provenance chip on every record.
- **Infrastructure/services.** Guided: one "what is at risk today" card across power, fuel, shop, enterprises and herd health; Manual: the asset tables and the outage simulator; a blocked path always names the seam that is paused.

## Shared gaps

- **Published but unread, in every cluster.** `desks.lender`, `desks.farmPlan`, `desks.infrastructure`, `landEnterpriseStatusView`, `labourComplianceView`, the fuel observation and the top-level `tax` object are computed by the engine and dropped at the projection (`observation.ts:610-652`); `DeskViews` types most of them `unknown` (`protocol.ts:931-962`). Examples: `43-lender-covenant-collateral`, `15-adaptive-strategy-switching`, `78-conservation-lease`, `83-labor-compliance`, `82-fuel-logistics`, `51-tax-aware`.
- **Desks are record browsers, not decision boards.** Finance, People, Processing, Programs, Integrity and Land render whatever scalar fields a record happens to carry, by regex and field-name heuristics. Examples: `05-large-crew-multi-foreman`, `10-value-added-direct-marketing`, `38-records-logbook`, `91-acreage-report-spot-check`.
- **No pre-commit preview.** The player cannot see posted bid versus their terms, the worst case of a hedge, the coinsurance sentence before a claim, the covenant effect of a loan, the approval requirement of a delegation or the span of a manager before confirming. Examples: `30-elevator-matrix`, `35-contract-derivatives-marketer`, `43-lender-covenant-collateral`, `115-non-crop-asset-insurance`, `05-large-crew-multi-foreman`.
- **No settlement receipt.** A ticket preview exists but is not mounted after the sale; payroll withholding, claim paid-versus-estimate and rent postings never reconcile line by line to the journal. Examples: `73-processing-auction-market`, `21-coop-hedging`, `16-risk-first-insurance`, `20-pure-tenant`.
- **Obligations are anonymous deadline rows.** Rent, payroll, premium, tax installments, filings and fuel deliveries appear as a flat scroll with no Pay verb, funding source, severity pin or link to the source record. Examples: `20-pure-tenant`, `34-liquidity-manager`, `51-tax-aware`, `83-labor-compliance`, `87-seasonal-hiring`.
- **The Guided catalog misses the business verbs while Manual has them as specialist tools.** Lease actions, hire market, negotiation rounds, borrow/repay, payroll, PPE, acreage filing and refuel are reachable only by tool name. Examples: `20-pure-tenant`, `108-negotiated-sale-and-lease-marketer`, `87-seasonal-hiring`, `34-liquidity-manager`, `83-labor-compliance`, `91-acreage-report-spot-check`.
- **The season recap has no business attribution.** No insurance, crew, tax, fuel, tenancy or marketing-book line reconciles the year. Examples: `16-risk-first-insurance`, `25-identity-preserved-contract-grain`, `55-crew-development`, `82-fuel-logistics`, `78-conservation-lease`.
- **Refusal codes and glossary holes.** `language.ts` lacks `STANDSTILL_BLOCK`, `SLOT_FULL`, `NOT_AT_ELEVATOR` and most finance codes; the glossary lacks shrink, reserve, hazard factor, reservation price and tax basis. Examples: `53-biosecurity-disease`, `30-elevator-matrix`, `83-labor-compliance`, `26-custom-hire-operator`.

## Shared foundations (build once)

- **One typed business projection.** Give every business slice a typed `DeskViews` member (finance, lender, infrastructure, valueAdded, customHire, labour, fuel, tax, farmPlan, negotiation, landEnterprise) with a single flattener that reads nested blocks instead of the 14-scalar record walk (`protocol.ts:931-962`, `sessions/observation.ts:610-652`). This is the layer that unblocks the most members.
- **One desk chrome.** A KPI header with basis chips (`Settled` / `Estimate` / `Not published`), a pinned "needs you" strip, tab badges and one keyboard order, mounted in `office-dialog.tsx` on the Finance, Market, Land and People desks - not a new panel per report.
- **One preview card and one receipt card.** A shared component pair: preview shows posted versus yours, worst case, a one-line cause and estimate-versus-settled; receipt shows each settled line and links to the journal row and source record (needs entity refs in `InboxEntryView`, `protocol.ts:1160-1170`).
- **One obligation wall.** A single deadline projection with due date, severity, funding source, amount in units and an inline verb; the flat `finance-desk.tsx:1020-1046` list becomes its first consumer, then payroll, filings and fuel deliveries join it.
- **One Guided verb pass.** Extend `action-catalog.ts` once for the missing business verbs so Guided and Manual show the same board with the same names; Manual keeps every field editable, Guided defaults to one verb per card.
- **Juice discipline.** Money moments settle at level 1-2 in Guided (cash and liability rows settle together, a held pay releases visibly); level 3 only at a milestone (first foreman, first co-op dividend, first filed tax year); never a toast storm for routine postings.

## Plan of attack

- **Phase 1 - Shared business spine (P0):**
  - `[L]` Typed, projected business slices plus the flattener, replacing regex field-name guessing on every desk - Guided: each desk shows labeled values with units or an honest "not published" chip; Manual: the same board with raw fields behind a disclosure - serves: all 31.
  - `[M]` Desk KPI header with basis chips: cash, NAV ordinary versus forced-liquidation basis, solvency chip, counterparty standing, covenant headroom - Guided: one line per number with a sentence; Manual: the same numbers with their source fields - serves: `114`, `115`, `16`, `21`, `34`, `43`, `51`.
  - `[M]` Preview card and settlement receipt pair, first wired to sales, hedges, loans, claims and payroll - Guided: confirm shows the preview, then the receipt; Manual: both stay in the ticket history - serves: `10`, `16`, `20`, `21`, `25`, `30`, `34`, `35`, `43`, `73`, `108`, `115`.
  - `[M]` Obligation wall with severity pinning, funding source and inline verbs, fed by one deadline projection - Guided: a Pay/File/Act button on each row; Manual: the row links to its source record - serves: `05`, `16`, `20`, `45`, `51`, `55`, `82`, `83`, `87`, `115`.
  - `[M]` Guided verb expansion pass: lease settle/notice/renegotiate/end, hire market, negotiation open/offer/walk-away, borrow/repay/refinance, pay payroll, buy PPE, file acreage, refuel, set tax election - Guided: one card per verb; Manual: already present, now with the same labels - serves: `15`, `20`, `21`, `26`, `34`, `38`, `43`, `55`, `78`, `82`, `83`, `86`, `91`, `108`.

- **Phase 2 - Finance/risk and marketing/contracts boards (P1):**
  - `[M]` Solvency and lender card: rating chip, covenant headroom with remedy cost, package checklist, collateral advance and release condition, distress tray, guarantee quote, projection drawer over `project_cash_flow` - Guided: the card states the next lender action; Manual: the same card with every covenant row - serves: `34`, `43`, `114`, `16`.
  - `[M]` Insurance command card: non-crop policies as first-class rows (asset picker, sum insured, deductible, coinsurance sentence), lapse countdown, incident card, claims tray with document checklist and notice position, aid receivable bucket - Guided: buy/renew/claim as three verbs; Manual: the policy drawer stays - serves: `115`, `16`.
  - `[M]` Tax sheet: basis ledger, election sheet, filing checklist with the day-300 window and guards, property-tax parcel card, close sheet with the three statements and a pass/fail strip, penalty notice - Guided: "file now" with what each guard means; Manual: the raw return tools - serves: `51`.
  - `[M]` Strategy plan card: filed plan versus variance, signal feed, pivot planner with preserved-versus-stranded diff, exit checklist, Resume/Cancel on paused orders - Guided: one pivot question at a time; Manual: the plan record and amendment log - serves: `15`.
  - `[M]` Contract book, offer board and option chain: forward/deferred/HTA/basis/min-price offers with price, floor, fee band, slot and capacity; committed versus held units; strikes, premiums and worst case before opening; shortfall and buy-back risk - Guided: compare three offers, then one confirm; Manual: the full book - serves: `21`, `25`, `35`, `44`.
  - `[M]` Destination matrix and outlet card: elevator rows with bid, basis, moisture disposition, shrink, drying, freight, queue and capacity; best-net explanation against the posted bid; missed-window tray; realized-price view; outlet comparison for livestock, processor and value-added lines - Guided: "best net today" with the reason; Manual: the matrix - serves: `10`, `30`, `44`, `73`.
  - `[M]` Negotiation room and lease card: round timeline, range bar with the hidden band redacted, counterquote, relationship chip, expiry meter, walk-away at every round; lease card with installments, notice days remaining, share settlement and per-lease verbs - Guided: one offer box with the band shown as a range; Manual: the session transcript - serves: `20`, `78`, `108`.

- **Phase 3 - People, records and services (P2):**
  - `[L]` People desk with tabs: Org tree with span counters, Delegation queue with an approval chip, Review inbox with pay withheld, Payroll card with due date, premium and withholding, Performance with sample sizes, Hire market and ramp completion date, Morale with top reasons and resignation risk - Guided: Review leads when it has items; Manual: the roster table - serves: `05`, `55`, `87`.
  - `[M]` Employer compliance tab: filings with due date and penalty, PPE store with hazard factors, penalty ledger with linked duplicate lines, comp premium preview, injury notice - Guided: "what you owe and when"; Manual: the filing forms - serves: `83`, `87`.
  - `[L]` Records and filings desk: coverage meter, due list, gap cards, log composer with provenance chips, verification findings, audit packet preview, FSA card, acreage wizard prefilled from planted history, tolerance readiness panel, documents checklist - Guided: one "file the gap" pass; Manual: the id browser stays as reference - serves: `38`, `86`, `91`.
  - `[M]` Spray ticket composer: completeness meter naming missing fields, drift-exposure preview, stop-rule card, read-back comparison, execution board, breach receipt, planned-versus-applied table - Guided: a checklist that will not submit blank; Manual: the schema form - serves: `85`.
  - `[L]` Yard and services board with Power, Fuel, Shop and Enterprises tabs: grid state, reserve hours, critical loads, transfer switch, blocked automation, outage simulator; yard tank with tier prices and delivery queue; shop bays with paused orders, parts ETA and fleet value; enterprise cards with cap meter and custom-hire sell side - Guided: one "what is at risk today" card; Manual: the asset tables - serves: `18`, `26`, `39`, `45`, `82`.
  - `[M]` Herd health and movement card: standstill and disease in the herd header and Sell tab, movement certificate drawer, outbreak and depopulation card with typed confirmation, biosecurity checklist - Guided: the standstill days and the next allowed action; Manual: the certificate list - serves: `53`, `73`.

## Core dependencies

- Span limits, payroll settlement, penalties, covenant results and remedies, negotiation bands, market design and insurance payout math are engine truth; the UI displays them and never recomputes them.
- Several members need server-side typed projections before any honest card exists (lender, infrastructure, labour compliance, fuel, tax, value-added lines, custom hire, land enterprise); until then each card ships with a "not published yet" state and a reason.
- Small core fixes gate three items: lien release as a first-class action (`43`), `terminate_lease` releasing the materialized field (`20`), and the conservation-lease breach alert naming the right recovery tool (`78`).
- The acreage tolerance result is provisional by design (`91`); the panel must say it is payment-day evidence, not a hard pass.
- Records filing, spot checks, payroll deadlines, policy notice windows and lease renewal dates all read the same day clock; one deadline projection must own them so two desks cannot disagree about a due day.
- Redaction stays in force (`redactSeeds`): wages, performance, counterparty scores and tax fields must survive it, and a redacted field shows "hidden", never zero.

## Quick wins

- `[S]` Add a Counterparty tab under Money in `office-dialog.tsx` reading the existing standing slice - serves: `114`.
- `[S]` Give the margin-call banner an amount, cure days and the consequence of inaction - serves: `21`, `35`.
- `[S]` Show litres, capacity and reserve on the machine fuel gauge, and add a `refuel` hint - serves: `82`, `39`.
- `[S]` Put a payroll due-date ring and withheld-pay line on the existing hourly payroll card - serves: `05`, `55`, `83`, `87`.

## Exit criteria

- Re-run the group's 31 prompts; each verdict stays the same or improves, and the ledger is regenerated with `python3 gameplay_ux_reports/_rerun/rebuild_ledger.py`.
- No persona on the Finance, Market, Land, People or Equipment desk meets an unlabeled engine slice or a bare refusal code; every number carries a unit and a basis chip.
- Every money obligation on the wall has a due date, an inline verb and a receipt that reconciles to the journal.
- Each persona's core loop is completable in Guided mode without opening the tool browser, and Manual mode shows the same board with every field editable.
