# Welfare premium - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/50-welfare-premium-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd board already shows each herd's welfare band, score, premium multiplier, component scores and issues, the certification desk shows the welfare program with premium, fee, audit chance and processor outlets, and the herd page carries care-due chips, stocking density, paddock rest and a sale gate; but there is no Welfare Desk, no care ledger with intervals and coverage, no outlet-level premium comparison, no transport planner and no season reconciliation.

## What the prompt asks for

- Read the welfare state in one place: band, score, premium multiplier, care ages, neglect flags, housing and transport readiness.
- Keep care current: feed, water, bedding, cleaning, vaccination, deworming, foot trim, shearing, inspection, vet and disposal, with intervals, coverage and gaps visible.
- House humanely: capacity, headroom, fence and water gates, 21-day paddock rest, residual limits and stocking density.
- Handle gently: calving assistance, routine procedures and shearing with dystocia risk, skilled operators and paid complications shown.
- Transport carefully: the condition and hours a load will use, mortality and shrink risk, and the price effect per outlet.
- Settle the premium honestly: which outlet pays the multiplier, which applies a processor floor, which ignores the standard.
- Prove the year: reconcile care, housing, transport and treatment against premium cash, blocked sales, mortality and NAV.
- Screens: a Welfare Desk with Score, Care, Housing, Husbandry, Transport, Premium and History tabs; a band meter on the herd tile; suggestion cards; journal and inbox lines.
- Feedback: cost, band effect and premium at stake before commitment; band and score change, ledger update and premium line after; estimate versus settled premium; an in-dialog receipt per care round, transport and sale.
- Never hide which outlets pay the premium, the processor welfare floor, or the difference between a welfare label and a price.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Welfare band, score and premium multiplier per herd | yes | partial | no | Herd board badge `Welfare {band} {score} · ×{mult}` (`animals-desk.tsx:2961-2978`; `welfareReadout` at `herd-plan.ts:1661-1690`) |
| Why the band is what it is | partial | partial | no | Component line and concerns line (`animals-desk.tsx:3003-3024`; components `herd-plan.ts:1646-1655`); no trend |
| Care tasks, ages and due list | partial | partial | no | Care-due chips: due list, neglected, withdrawal, bedding age, headroom, enabling tool (`animals-desk.tsx:2135-2180`; `herdCareRows` at `herd-plan.ts:99-139`) |
| Care intervals, coverage and gaps | no | no | no | No ledger calendar or coverage map on any screen; only the current due row |
| Housing capacity, headroom, stocking | partial | partial | no | Stocking density against sustainable AU/ha with penalties (`animals-desk.tsx:2389-2460`); headroom chip (`:2162-2166`) |
| Paddock rest and residual | yes | partial | no | Rotation board with rest x/y days, residue band, fence and heated water (`animals-desk.tsx:2241-2388`) |
| Husbandry procedures with risk and skill | partial | partial | no | Castrate, hoof trim, vaccinate, deworm, shear, bedding verbs (`action-catalog.ts:128-138`, `:592-627`); no dystocia or complication preview |
| Transport condition, hours, shrink, mortality | no | partial | no | Transport args exist on sale forms (`action-fields.ts:879-880`), but `cull_livestock` fixes condition standard / 4 hours and ignores caller values (`animal-care.ts:1018-1030`, `:1121-1127`) |
| Premium by outlet (multiplier / floor / none) | no | no | no | Certification card lists processor outlet names (`certification-desk.tsx:353-355`); no per-outlet treatment or net |
| Certification program readout | partial | partial | no | Premium %, fee/acre, audit %, records required, transition years, carryover note, records count, herd panel (`certification-desk.tsx:294-410`) |
| Sale gate with standstill, quarantine, withdrawal | yes | partial | no | Ordered gate (`herd-plan.ts:853-948`) rendered by `SaleGateBanner` (`sale-gate-banner.tsx:35-99`) |
| Welfare report action | partial | partial | no | `get_welfare_report` catalog entry (`action-catalog.ts:1132-1136`) opens a generic form with an optional herd id (`action-fields.ts:463`) |
| Season reconciliation of premium, mortality, NAV | no | no | no | No welfare section in `season-recap.ts` |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- No Welfare Desk. Welfare is a badge on the herd board (`animals-desk.tsx:2961-2978`), a components line (`:3003-3024`) and a certification card (`certification-desk.tsx:294-410`), not a screen with Score, Care, Housing, Husbandry, Transport, Premium and History.
- No care ledger. The herd page shows only today's due chips (`animals-desk.tsx:2135-2180`); there is no per-task last done, interval, next due, coverage or gap list, and no crew roster beside it.
- No band trend. The component values are shown once with no history, so a student cannot tell whether care is improving the band.
- No outlet premium comparison. The processor outlets are names without price, treatment of the standard, or a net for the same lot (`certification-desk.tsx:353-355`).
- No transport planner. The only transport numbers come from the engine's fixed `transportWelfare` defaults inside `cull_livestock` (`animal-care.ts:1018-1030`), and the form's transport fields are accepted but ignored.
- No husbandry risk preview. Procedures open generic forms; dystocia risk, operator skill and complication cost are not laid out before confirm.
- No premium receipt. Nothing marks the premium as an estimate on the plan and settled on the ticket.
- No welfare suggestion. `suggestions.ts` has a generic feed card (`:147-153`) and a herd-risk card for heat, bedding and withdrawal (`:227-258`), but nothing for an overdue care duty or a falling band.
- No glossary or teach moment for band, premium multiplier, AU/ha, residual, shrink or dystocia; `glossary.ts` has an animal-unit entry (`:243`) and a setback entry (`:591`) only.
- No season reconciliation of welfare premium against care cost, blocked sales and mortality.

## Proposed UX

- **Welfare Desk (opened from the Cattle card or the herd tile)** with seven tabs - Score, Care, Housing, Husbandry, Transport, Premium, History - and a persistent header: herd picker, band meter with score, premium multiplier, care overdue count, stocking pressure, transport readiness.
- **Header:** each chip is icon + word + number ("Welfare good · 72 · ×1.03"), never a colour alone; the band meter carries `aria-label` "welfare band 3 of 5, good, premium x1.03".
- **Score tab:** the band meter with one row per contributing factor (space, housing, health, bedding, SCC, care, procedures, facilities) from `welfareReadout`, each with its value and a one-line plain meaning, plus a trend strip of the last recorded bands and a "what raises this" line naming the two weakest parts.
- **Care tab:** a ledger calendar, one row per task (feed, water, bedding, clean, vaccinate, deworm, foot trim, shear, inspect, vet, dispose) with last done, interval, next due, coverage and a gap badge; overdue rows sort first and each row opens the husbandry action with the herd preselected. Beside it a crew roster showing who is free, who is unavailable with the reason, and the duty gaps.
- **Housing tab:** the capacity bar and headroom, fence and heated-water chips, and a paddock list with rest x of y days, residual band and stocking density; moving animals is one bounded dialog with a preview.
- **Husbandry tab:** a calving-watch card with due date and dystocia risk word, procedure cards with operator skill, complication band and cost, and a shearing card with the annual clip guard and fleece age.
- **Transport tab:** a load planner - outlet, head (defaulted to the lot), condition, hours derived from distance with the limit shown - and the expected shrink %, mortality head and price effect per outlet; booking is disabled while hours exceed the limit, with the reason written.
- **Premium tab:** an outlet table where each row states "pays the welfare multiplier", "applies a processor floor" or "ignores welfare", beside the same-lot net; the premium line is marked **estimate** until the ticket settles it.
- **History tab:** every care task, procedure, transport and sale as a filterable table grouped by day.
- **Receipt:** each care round, transport and sale ends on a receipt - band delta, premium line marked estimate or settled, cash, next care date - with "Do another".
- **Primary flow:** read the band -> do the overdue care -> check housing -> handle a procedure -> plan transport -> compare outlets -> sell and read the receipt.
- **Empty state:** "No herd yet. Buy animals and start the care ledger; the welfare band follows the care you record."

## Data and server needs

- Project a welfare desk view per herd: band, score, premium multiplier, component scores, issues and a band history; the observation already carries `welfare` as an untyped slice (`protocol.ts:3474`; reader `herd-plan.ts:1661-1690`).
- Expose the care ledger (task kind, last done day/year, interval, next due, coverage) beyond the current due row (`readiness.herdCare`, `herd-plan.ts:99-139`).
- Attribute the welfare premium per outlet at sale time, or return an explicit "no welfare premium applied" reason; today only `premiumMultiplier` and processor names exist (`observe-views.ts:1087-1128`).
- Expose a transport preview (hours, condition, shrink, mortality, price effect) from `transportWelfare`; the cull path currently ignores caller transport args (`animal-care.ts:1018-1030`).
- Expose husbandry procedure risk, operator skill and complication cost for the preview.
- Add a season aggregation of care cost, premium earned, blocked sales, mortality and NAV to the recap.
- If the engine cannot attribute a premium to a lot, the ticket must say "no welfare premium applied" rather than implying one.

## Accessibility

- Keyboard path: farm map -> Animals card -> herd tile -> Welfare tab -> task row -> dialog -> confirm; the tab list supports arrow keys, Home and End (the herd page already does this at `animals-desk.tsx:1853-1885`), and focus is trapped and restored.
- No colour-only band or risk: every band, risk and premium chip carries a number, a word and an icon; the band meter has a text alternative.
- Units everywhere: head, AU/ha, cm residual, hours, % shrink, $/head, days rest, mg/head copper.
- The band trend and stocking chart get text summaries and table toggles.
- Reduced motion removes the band meter fill; the numbers are final. Sound is opt-in.
- 8th-grade copy; band, premium multiplier, AU/ha, residual, shrink and dystocia are explained on first use.
- At 360 px the care ledger, paddock list and outlet table stack without horizontal overflow; steppers and roster controls keep 44 px targets; axe is clean with the care dialog open.
- The band and premium state are in the accessible name as words ("band 3 of 5, premium x1.08"), not only a meter colour.

## Player mental model and learnability

- **Prerequisites:** animals need care and space; welfare is a condition, not a sticker; a rested paddock regrows; transport stress costs weight and sometimes lives.
- **Likely misconception:** a welfare label automatically raises every price. The Premium tab must show that one outlet pays the multiplier, one applies a floor and one ignores the standard.
- **First success:** completing a care round and seeing the band hold or rise with the component that moved named.
- **Teaching order:** care -> housing -> husbandry -> transport -> premium -> certification.
- **Safe practice:** practice mode with a small herd; transport can be previewed without booking; a sale can be cancelled before confirm.

## Usability risks

- **A completed task is read as a premium** - prevention: the care row shows done while the band and the outlet premium stay separate; recovery: the Score tab shows the factors.
- **The welfare label is assumed to gate every outlet** - prevention: each outlet states multiplier, floor or none; recovery: the Premium comparison table.
- **Transport hours are underestimated** - prevention: hours are derived from distance and shown against the limit; recovery: split the load.
- **Overstocking creeps in** - prevention: the capacity bar and pressure chip stay in the header; recovery: move animals with a preview.
- **Trust risk: the premium is shown before the sale settles** - prevention: the premium line is marked estimate on the plan and settled on the ticket; recovery: the settled ticket.
- **A care task looks done but was skipped for an unavailable hand** - prevention: the roster shows the gap and the skipped row, never a silent reassignment; recovery: assign another hand or reschedule.
- **An outlet that ignores welfare is ranked by headline price** - prevention: the comparison names each outlet's treatment of the standard beside its price; recovery: the net column for the same lot.

## Emotional experience and pacing

- **Before:** pride and duty - the animals depend on a routine.
- **During:** steady care with small worries - a lame ewe, an unrested paddock, a load that is too long.
- **After:** satisfaction when the premium posts; discomfort when an audit fails.
- **Peak and ending:** the first premium sale is the peak; the certification recap is the ending - band, care coverage and money. Remove moralizing: a failure is information, not shame.

## Juice and feedback moments

- **Care round complete** (level 1): the ledger rows stamp done and the band meter settles; reduced motion: static stamps; sound: a soft pen tick, opt-in.
- **Premium sale** (level 3): the multiplier line lights and the net counts to the settled value; reduced motion: final ticket; sound: a warm coin settle, opt-in.
- **Paddock rested** (level 2): the paddock card turns ready after its rest days; reduced motion: static ready badge; sound: none.
- **Transport delivered** (level 2): the load card stamps delivered with shrink and mortality; reduced motion: static card; sound: a low truck door, opt-in.

## Open questions

- Should welfare be a single band or a set of standards (housing, handling, transport) with separate premiums?
- How much of the premium should be visible before the sale, and how much is discovered on the ticket?
- Is the processor floor a fair second path or a trap?
- Can a student feel the difference between a label and a practice in one season?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The welfare band shows its contributing factors and a trend.
- [ ] Care tasks show intervals, coverage and gaps.
- [ ] Housing shows capacity, rest days, residual and stocking density.
- [ ] Transport shows the condition and hours actually used, shrink and mortality risk.
- [ ] The premium screen distinguishes the welfare multiplier, the processor floor and outlets that ignore the standard.
- [ ] A welfare rejection names the failing factors and the recovery.
- [ ] Care and premium post once, with no repeated shearing or care credit.
- [ ] Herds, tasks, outlets and crew are pickers; no raw id or tool name appears on the Welfare Desk.
- [ ] Head, hours and condition are bounded, unit-labelled and defaulted from the lot; the transport limit is shown before booking.
- [ ] The sale comparison states per outlet whether it pays the multiplier, applies a floor or ignores welfare, and the premium is marked estimate until settled.
- [ ] A skipped care task is visible with its reason, not silently reassigned.
- [ ] At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the estimate-to-settled premium transition.

## Core dependencies (out of scope)

- Welfare scoring, band thresholds, premium multipliers, stocking penalties and transport effects are engine models; the UI displays their outputs (`livestock-welfare.ts:26-86`).
- Processor minimums, outlet rules and animal prices are catalog/engine truth.
- The sale gate, care ledger and paddock rest are engine rules; the UI surfaces the state and the reason.
- If the engine cannot attribute a premium to a lot, the ticket says "no welfare premium applied" rather than implying one.
