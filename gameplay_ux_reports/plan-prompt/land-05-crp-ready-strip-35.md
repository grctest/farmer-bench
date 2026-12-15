# CRP-ready strip 35 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-05-crp-ready-strip-35.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the CRP pipeline is real end to end in the engine (eligibility gate, timely acreage-report prerequisite, capped Night rental with a breach path) and the catalog exposes `Enroll a parcel in CRP` and `File the acreage report`, but the strip has no card outside the Land desk, there is no conservation tab with practice, term, duties or calendar, the acreage deadline is a generic row with a raw tool chip, and the payment is legible only as a ledger line.

## What the prompt asks for

- A parcel card for the 35-acre C-soil strip with a leaf badge, tenure, rent/NAV contribution and "Program eligible".
- A conservation detail tab: a practice picker in plain words, annual payment per acre and total, contract term, duties checklist and deadline calendar.
- A three-column decision card comparing Enroll / Farm / Sell over five years on cash, effort, risk and soil outcome, with a neutral summary line.
- Enroll with a confirm dialog showing the estimate, total contract value, year-one clawback, rent-versus-buy cash and the filing deadline.
- File the acreage report from a countdown deadline card that pre-fills acres and crops from the parcel.
- See the annual payment post once into the inbox and ledger with a NAV bucket update and an inspectable acres × rate breakdown.
- Maintain cover and duties; exit with a clawback preview; sell only after the lien is released.
- Refuse duplicate enrollment with a plain reason and a link to the existing contract.
- Guided Farm: map parcel card, conservation strip detail, deadline suggestion, payment card, decision card.
- Manual: More Tools > Land (lease, buy, sell, enroll, file a report), Records > Parcels, schema forms with a parcel picker.
- AI cockpit: the enroll/farm/sell decision, filing step and payment outcome as separate inspectable trace events.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Strip card with leaf badge, acres, soil, price, tenure, eligibility | no | partial | no | The Land desk parcel table shows tenure, soil, rent and owner (`land-desk.tsx:366-450`) from `ParcelRow` (`land-plan.ts:8-16`), but nothing reads `features` or price, and the farm board draws fields, herds and buildings only (`farm-board.tsx:481-578`) |
| Program eligibility visible | no | partial | no | `program_eligible` is a catalog feature on the strip (`catalog/data/parcels.json`); the auction readout publishes `programEligible` and `parcelFeatures` (`land-auctions.ts:237-242`), but the parcel table never reads them |
| Conservation tab: practice, rate, term, duties, calendar | no | partial | no | Program records render financials, timeline, spot-check, audit and NAV sections (`programs-desk.tsx:428-451`); there is no practice picker, term reader, duties checklist or payment calendar |
| Enroll in CRP with preview and confirm | partial | partial | no | `enroll-crp` is curated with `parcelId` and `leaseId` (`action-catalog.ts:1251-1256`); `parcelId` is a free-text input because no parcel entity family exists (`entity-options.ts:171-199`); the dialog has review and receipt stages (`action-dialog.tsx:86, 443-506`) |
| Acreage report deadline card with one-click prepare | partial | partial | no | `file-acreage` is curated requiring `crop` and `filedAcres` (`action-catalog.ts:1530-1534`; `action-fields.ts:458`); the deadline tab shows kind, days, amount and an `Open <tool>` chip (`journal-panel.tsx:546-643`); the FSA deadline is day 137 (`programs.ts:125`) |
| Annual payment in inbox, ledger and NAV | partial | partial | no | The Night posts `CRP rental <parcel>` to cash and gov payments under the cap (`transfers-night.ts:349-440`); the inbox shows generic turn lines; the NAV breakdown is a generic bucket table (`finance-desk.tsx:1436-1468`); no payment card names acres × rate |
| Clawback / early-exit preview | no | partial | no | `unenroll_crp` is a registry tool with no catalog entry (`leases.ts:2269-2325`); a leased CRP parcel carries a `CRP_COVER` conservation restriction with notice day and $250 clawback (`leases.ts:2240-2268`), rendered only on the animals desk lease card (`animals-desk.tsx:2659-2678`) |
| Duplicate enrollment refusal with link | partial | partial | no | The engine returns `ALREADY_ENROLLED` or `PROGRAM_CONFLICT` with `conflictsWith` (`leases.ts:2194-2226`); `language.ts:97-101` explains both, but nothing links to the existing contract |
| Sell the strip with lien handling | partial | partial | no | `sell-land` requires `parcelId` (`action-fields.ts:419`); the engine refuses with `SALE_REQUIRES_LIEN_RELEASE` (`language.ts:127`); the asset-sales slice is a generic engine readout (`market-desk.tsx:1145-1149`) |
| Empty state | no | no | no | The Programs desk only says "No program records match" (`programs-desk.tsx:616-619`) |
| AI trace of enroll, file and payment | no | no | partial | Round trace groups calls by domain with rejected codes explained (`decision-trace-panel.tsx:107-160, 240-366`); no land-specific grouping or payment event |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The strip has no identity in Guided Farm.** Parcels are absent from the farm board (`farm-board.tsx:481-578`), and the Land desk is one tab inside the office dialog (`office-dialog.tsx:78-83, 540-640`), so the 35 C-soil acres and their leaf opportunity are invisible from the map.
- **Eligibility is dropped at the projection.** `ParcelRow` carries acres, tenure, soil, rent, owner and expiry only (`land-plan.ts:8-16`), so the strip's `program_eligible` feature never reaches a player surface even though the catalog owns it.
- **Enrollment is a form, not a contract.** The dialog shows the required fields and a dry-run preview when the tool accepts one; there is no practice description, term, duty list or payment day, although the engine publishes a mid-band contract length and a payment day (`calibrated-finance.ts:395-410`).
- **The deadline is generic and late-unaware.** The deadline tab prints `titleCase(kind)`, days, amount and an `Open <tool>` chip (`journal-panel.tsx:546-643`); nothing names the strip, pre-fills `crop`/`filedAcres`, or explains the late-filing path.
- **The payment is only a ledger line.** `crpRentalNight` posts the rental, withholds on a planted-cover breach and can unenroll (`transfers-night.ts:349-440`), but no card mirrors it with acres × rate, and the conservation NAV bucket is not singled out in the NAV breakdown.
- **Exit is hidden.** `unenroll_crp` is not in the curated catalog, so it appears only as a humanized specialist chip (`action-catalog.ts:2673-2696`) with a text `parcelId`; the clawback preview is not shown before confirming.
- **Duties live on the wrong desk.** The lease conservation code, notice day and clawback appear in the animals desk lease card (`animals-desk.tsx:2659-2678`), not beside the strip.
- **The land-enterprise slice is mostly unused.** `desks.landEnterprise` publishes enrollments, alerts, bands, clawback previews and enrolled acres (`protocol.ts:1974-1983`), but the UI consumes only two counts (`office-dialog.tsx:421-437`).
- **Refusal recovery is weak.** `ALREADY_ENROLLED` copy says to open the existing contract (`language.ts:97-98`), yet the dialog has no id or link to do it.

## Proposed UX

- **Strip card on the farm board** beside field tiles: `CRP-ready strip · 35.0 ac · C soil · $1,800/ac · Program eligible` with a leaf icon plus the words, tenure chip, annual rent or `owned`, NAV contribution and a `Conservation` button that opens the Land tab on this parcel.
- **Conservation strip detail** (Land tab, opened from the card): header with acres, soil and tenure, then four sections.
  - `Contract`: a practice picker whose rows are plain descriptions (`Permanent cover on sensitive ground`), `$245/ac · $8,575 a year (est.)`, `Term 10-15 years (published mid-band: 13)`, `Payment day 200`, and a footer `The engine settles eligibility and the rate; this is the published band.`
  - `Duties`: checklist rows (`Cover maintained`, `No tillage in the nesting window`, `Setbacks honoured`) each with a worded status chip (`met`, `at risk`, `breached`) and the engine notice.
  - `Calendar`: `Acreage report due day 137 · 12 days left` with `Prepare report`, and `Payment expected day 200`.
  - `Uses`: the three-way comparison.
- **Decision card** (`Enroll / Farm / Sell`) as three aligned columns, each with five-year cash, effort in crew rounds, risk (`payment at risk`, `market variance`) and soil outcome, followed by a neutral sentence built from the numbers: `Enrolling pays $X over five years with no harvest; farming could pay $Y-$Z; selling realises $W now.` It recommends nothing.
- **Confirm dialog** (shared shell): `Annual payment $8,575 est. · 13 years · $111,475 total est.`, `Year-one clawback if you exit: $1,715 est.`, `Rent versus buy: ...`, `File the acreage report by day 137`, with `Sign the contract` as the explicit confirm and `Not yet` as the default.
- **Deadline card** in the plan queue and inbox: `Acreage report due in 12 days · 35 ac · corn` with `Prepare report`, which opens the form with crop and acres filled; a late row reads `File a late report with the FSA office` with a plain explanation of what stays at risk.
- **Payment card** in the inbox: `CRP payment $8,575 deposited for 35.0 acres · $245/ac · day 200`, expanding to the ledger line and the NAV bucket `Conservation land +$X`; a breach card reads `Rental withheld: cover was planted` with the $250 fine and the unenrollment.
- **Exit dialog**: the engine clawback figure or `No clawback is published for this contract`, the acres restored, and `Not yet` as the default with `Exit anyway` requiring a reason.
- **Empty state** on the Land tab: `No conservation contracts yet. The CRP-ready strip is eligible - open it from the farm board.`
- **Primary flow:** see the strip -> inspect eligibility and the payment band -> compare enroll/farm/sell -> sign with the preview -> file the report before day 137 -> receive the payment card -> keep cover or exit after reviewing the clawback.

## Data and server needs

- Project parcel `name`, `features`, `purchase_price_cents_per_acre` and `annual_rent_cents_per_acre` into `ParcelRow` and the parcel table (`land-plan.ts:8-16`; `catalog/data/parcels.json`).
- Add a typed CRP contract slice: parcel, enrolled acres, rate, annual payment, contract years, payment day, duties with status, acreage deadline/filed day and clawback preview. The engine already computes these (`calibrated-finance.ts:359-427`; `programs.ts:124-125`; `transfers-night.ts:328-440`), while `programHints` carries only id plus enabling tool (`observe-views.ts:1682-1690`).
- Type `context.deadlines` (today `readonly unknown[]`) so the deadline card can bind a parcel and pre-fill the report; each row already publishes `enablingTool` (`journal-panel.tsx:585-630`).
- Surface the Night CRP posting as a structured inbox entry with amount, acres, rate and year, plus the `gov_payments` ledger line and the conservation NAV bucket (`transfers-night.ts:420-440`).
- Add `unenroll_crp` and its exit preview to the curated catalog (`leases.ts:2269-2325`), and publish a clawback preview for an owned parcel or an explicit `none`.
- Move the lease `conservationRestriction` readout from the animals desk to the strip card (`animals-desk.tsx:2659-2678`).
- Link `ALREADY_ENROLLED`/`PROGRAM_CONFLICT` to the conflicting contract id (`conflictsWith`, `leases.ts:2194-2226`), and add `MISSING_ACREAGE_REPORT`/`ACREAGE_REPORT_LATE` copy to `language.ts`.

## Accessibility

- The leaf badge is icon plus text; eligibility always reads as words, never as a green dot.
- Deadline countdowns are text ("12 days left"), sorted by the engine `daysUntil` (`journal-panel.tsx:557-574`).
- Money and acres use tabular figures with units, and the payment card writes both per-acre and total.
- The decision card keeps a text summary under the columns, and its three options are `aria-pressed` buttons.
- Keyboard path: farm board strip card -> Land tab -> Conservation strip -> dialog -> receipt; focus returns to the strip card on close (`action-dialog.tsx:217-230` already restores focus and guards a dirty draft).
- Reduced motion removes the deadline pulse and the payment count-up; the amount appears at its settled value.

## Player mental model and learnability

- **Prerequisites:** the student knows land can be leased, bought and farmed, and that some land can earn without a combine.
- **Likely misconception:** a conservation program is a one-click subsidy. The tab must lead with the practice, term, duties, filing deadline and payment day before any enroll button.
- **First success:** enroll the strip, file the report before day 137, and see the payment card in the inbox and the ledger.
- **Teaching order:** eligibility ("why this strip") -> compare uses -> enroll -> file -> first payment -> maintain cover -> exit terms.
- **Safe practice:** the decision card and confirm preview are read-only until `Sign the contract`, and a refused enrollment leaves the parcel unchanged.

## Usability risks

- **Missing the acreage report deadline** - prevention: a countdown card names day 137 and `Prepare report` pre-fills; recovery: a late-filing path explains the FSA step and keeps the contract visible.
- **Double-enrolling the same acres** - prevention: the strip card shows `Already in a contract` and disables those acres; recovery: the refusal links to the existing contract.
- **Removing cover in a sensitive window** - prevention: the duties checklist names the nesting window and no-till period; recovery: the warning shows the payment at risk and offers `Restore cover`.
- **Trust risk: reading the estimate as a promise** - prevention: the annual amount is labelled `est.` with its band source, and the settled card looks different; recovery: the ledger line reconciles to the card.

## Emotional experience and pacing

- **Before:** curiosity - land that pays without a combine, small enough to hold in one hand.
- **During:** responsible paperwork with real stakes: a term, duties, a calendar and a clawback.
- **After:** quiet pride when the payment posts and the cover is alive; resolve when a duty is due.
- **Peak and ending:** the first annual payment is the peak; the year-end NAV and ledger line is the ending. Remove the fear that signing is a trap.

## Juice and feedback moments

- **Contract signed** (level 2): the contract card settles from draft to an `Active` stamp and the payment calendar fills in; reduced motion: instant card with a static badge; sound: none.
- **Annual payment posts** (level 3): the inbox card and ledger line appear together with `$245/ac × 35 ac`; reduced motion: final values with a one-frame highlight; sound: none (an opt-in chime later).
- **Deadline approaching** (level 1): the countdown turns from muted to warning text and gains `Prepare report`; reduced motion: same text change; sound: none.

## Open questions

- Should the first contract be short enough to finish before the strip can be farmed again, or is the full mid-band term the better teaching shape?
- Is the decision card more useful with a neutral summary or with none at all?
- How much of the FSA-style paperwork is teaching and how much is friction a student will resent?

## Acceptance criteria

- [ ] A student can lease or buy the strip, enroll, file and receive a payment without reading JSON or a tool name.
- [ ] Eligibility, the filing deadline and the payment estimate are visible before the player commits.
- [ ] Early exit shows the clawback, or says explicitly that none is published, before confirmation.
- [ ] A duplicate enrollment is refused with a plain reason and a link to the existing contract.
- [ ] The annual payment appears in the inbox, journal and ledger and can be inspected as acres × rate.
- [ ] Selling the strip removes it from NAV exactly once and explains a blocking lien.
- [ ] The strip can be farmed after the term ends.
- [ ] The enroll and filing dialogs share one shell, and no program code, parcel id or tool name appears where the practice name and acres work.
- [ ] The practice picker names each practice, its rate and term; acres are bounded to eligibility; the annual amount is labelled `est.` until settled.
- [ ] Enrollment and filing each end in a receipt, and `prepared` is visibly different from `filed`.
- [ ] The decision card stacks at 360 px with no overflow, axe is clean for serious/critical, and a test names "an overlapping enrollment is refused with a link to the existing contract".

## Core dependencies (out of scope)

- Exact CRP rates, practice rules, eligibility flags, contract years and the FSA calendar are engine/catalog truth (`calibrated-finance.ts`, `programs.ts`, `parcels.json`).
- Soil-quality NAV adjustment, rent-band multipliers and auction bids are engine math (`parcel-transfers.ts`, `land-auctions.ts`).
- Annual payment posting, the program cap and the NAV bucket live server-side in the Night settlement (`transfers-night.ts`); the UI can only display what the engine settles.
