# Flower seasonal-labor farmer (peak cutting crew and delivery commitments) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/98-flower-seasonal-labor-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The crew layer is real and now richer than the earlier audit credited: worker cards show skill, wage/hour, fatigue, morale, overtime, span limit, no-show probability, certifications and qualified operations (`src/_astro/src/components/game/people-desk.tsx:73-101,292-400`), and the crew plan publishes an onboarding ramp ("ramping up for N more days"), a peak week quote and reassignable absence hints (`src/_astro/src/game/crew-plan.ts:79-153,261-302,437-474`). But there is no Peak calendar with bloom band and headcount against need, no hire-market drawer with candidates and peak premiums, no delivery-readiness panel, no payroll/filings card, and no cost-per-cut breakdown. The glossary defines `fatigue`/`overtime` (`src/_astro/src/game/glossary.ts:567,621`) but not "peak premium", "PPE", "ramp" or "cost per cut".

## What the prompt asks for

- Read the crew situation before the peak: candidate depth, wage asks, skill, exposure, next tool.
- Hire into the peak with premiums, skill bands, candidate identity and clean rejection rollback.
- Schedule cuts to qualified hands; a binder requires a qualified cutter, not a caller label.
- Develop the crew: training, coaching and promotion change quality/speed with morale and resignation risk visible.
- Protect the crew: fatigue/rest, PPE stock and inspection, safety evaluation and honest injury effects.
- Pay and file on time: payroll, workers' comp, compliance filings and deadline alerts.
- Know cost per cut: cuts joined to hiring, wages, onboarding hours and delivery commitments.
- Repeat a hiring/cutting cycle across a year boundary.
- Show a deal before commitment: hire premium, ramp length, wage/day and the delivery consequence.
- End hire, cut, rest, PPE and payroll in an in-dialog receipt with "Hire another" / "Schedule the next cut".
- Warn on a short crew near peak, fatigue over threshold, PPE below minimum, filing due and payroll shortfall.

## Current UX support

Legend: yes = a player-facing surface covers the requirement; partial = something exists but misses state, preview or recovery; no = nothing player-facing exists; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Peak calendar: bloom band, deliveries, headcount vs need | no | no | no | No peak calendar; crew quotes publish `peakWeek` (`crew-plan.ts:92,143-150`) but no headcount-vs-need surface |
| Hire market: candidates, wage, premium, certifications | no | partial | no | People desk derives crew from records and custom-hire offers ("Buyer standing", "season cap left") (`people-desk.tsx:805-828`); no candidate cards |
| Hire with peak premium and clean rollback | partial | partial | no | `hire_worker` registered (`src/farmbench/tools/registry/workforce.ts:58-64`); no premium tag or rollback copy |
| Qualified cutter binding | partial | yes | partial | Work order flag `operatorQualified === false` shows "operator not qualified" (`work-orders-desk.tsx:140-141`); no qualified-only picker |
| Crew development: training, morale, resignation risk | partial | partial | no | Skill, morale chip, certification attempts/retry day on crew card (`people-desk.tsx:335-383`); no promotion/resignation-risk control |
| Fatigue, rest, PPE, injury | partial | partial | partial | Fatigue band and hour readout (`people-desk.tsx:342-343`), ill/injured badges (`:317-318`), fatigue suggestion (`suggestions.ts:397-406`); `buy_ppe` is Manual-only (`compliance.ts:961-963`) |
| Payroll and filings with deadlines | partial | partial | no | "Wages due" deadline (`people-desk.tsx:1037`), payroll board imports (`:13-14,32-34`); no comp premium or filing card |
| Cost per cut with breakdown | no | partial | no | Enterprise labour line (`florist-bench.tsx:186-189`); no cut count joined to hiring/ramp/comp |
| Delivery commitments with readiness | no | no | no | Settlement tickets exist (`settlement-desk.tsx:541-596`) but no readiness in bunches or shortfall action |
| In-dialog receipt with "Hire another" | partial | partial | no | Generic receipt stage (`action-dialog.tsx:476-506`); no premium/fatigue/cost-per-cut lines |
| Deal before commitment | partial | partial | no | Preview digest/hash (`action-dialog.tsx:516-546`); no premium/ramp/first-week block; some tools cannot be previewed (`:427-428`) |
| Empty state / first-hire teaching | partial | n/a | no | "Only the owner is on the crew. Hire a hand before delegating work." (`people-desk.tsx:1676`); hint mentions 14-day ramp (`hints.ts:28`) |
| Keyboard, icon+word, units, 360 px | partial | partial | no | Focus trap (`action-dialog.tsx:166`); glossary `fatigue`, `overtime` (`glossary.ts:567,621`) |

## Gaps

- **No Peak calendar or hire market.** Nothing shows days to bloom peak, headcount against need, or candidate cards with wage asks and peak premiums; the crew plan's `peakWeek` (`crew-plan.ts:143-150`) is not surfaced.
- **No delivery readiness panel.** Delivery windows and readiness in bunches are absent; the settlement desk inspects tickets (`settlement-desk.tsx:541-596`) but not forward commitments.
- **No cost-per-cut.** The enterprise panel shows an aggregate labour line (`florist-bench.tsx:186-189`) but nothing joins cuts to hiring, ramp, onboarding and comp.
- **No PPE or safety surface.** `buy_ppe` and compliance filings are Manual tools (`src/farmbench/tools/registry/compliance.ts:930-963`); no stock, inspection or injury-cost card.
- **No payroll/filings card with premium separation.** Only a "Wages due" deadline (`people-desk.tsx:1037`) is visible.
- **Teaching gaps.** `hints.ts:28` mentions a 14-day ramp; `glossary.ts` has no peak premium, PPE, ramp or cost-per-cut entries; `tutorial.ts` has no peak branch.
- **Raw ids on surface.** Crew cards show `worker.id` in monospace (`people-desk.tsx:324`) where a name/role label would match the prompt's no-id criterion.
- **Receipt/Escape limits.** Escape only raises a dirty-discard prompt and returns in the receipt stage (`action-dialog.tsx:262-271`).

## Proposed UX

- **One People desk** with a Peak calendar always visible: bloom peak band, florist delivery flags, and `2 of 6 cutters needed` against need. Reuse the crew-plan `peakWeek` data (`crew-plan.ts:143-150`) rather than inventing dates.
- **Hire-market drawer:** candidate cards with skill band, wage ask, peak-premium tag, reliability and certifications; the hire preview separates base wage, peak premium and first-week cost, with a "wait until off-peak" comparison and clean rollback copy.
- **Crew board:** keep the existing cards (`people-desk.tsx:292-400`) and add an assigned-cut tag, a morale band and a resignation-risk chip with reasons; use a qualified-only, named picker for cut binding and keep the `operator not qualified` refusal (`work-orders-desk.tsx:140-141`).
- **Delivery commitments panel:** each order with grade, quantity, window, readiness ("crew can cut 90% of this by the window") and a shortfall action with standing consequence.
- **Payroll & filings card and cost-per-cut line:** amount owed, cash, days to deadline, comp premium, PPE stock, open filings; the cost-per-cut line shows hiring, wages, ramp and comp components, or "components only" if the engine publishes no rate.
- **Primary flow:** People desk -> Peak calendar -> Hire -> Ramp -> Schedule cut -> Fatigue/PPE -> Payroll -> Delivery readiness -> season recap. AI cockpit gets a read-only labour job view; Manual keeps the schema forms.

## Data and server needs

- Project peak band, needed vs available cutters, delivery windows and readiness in bunches onto a `DeskViews.people` slice; reuse `crew-plan.ts` helpers (`peakWeek`, `onboardingRamp`, `absenceHints`).
- Publish candidate skill/wage/peak premium/reliability from the hire market for the drawer, or show "market not published" rather than inventing candidates.
- Publish comp premium, PPE stock, filing due dates and cost-per-cut components; keep `redactSeeds`.
- Surface `hire_worker`/`buy_ppe`/`file_labour_compliance` enabling tools beside blocked cards (`workforce.ts:64`, `compliance.ts:932-963`).
- Add glossary entries for peak premium, PPE, ramp and cost per cut; keep `fatigue`/`overtime` (`glossary.ts:567,621`) and the 14-day ramp hint (`hints.ts:28`).
- Prefer names over the monospace worker id currently shown (`people-desk.tsx:324`).

## Accessibility

- Keyboard path: People desk -> crew row -> action -> receipt, focus trapped and restored (`action-dialog.tsx:166,282-284`), visible dismiss because Escape is gated (`:262-271`).
- No colour-only status: peak, fatigue, PPE, morale and risk each carry icon + word; morale/fatigue bands have text (`people-desk.tsx:342-343,364-366`).
- Units and tabular figures: `$38/day`, `1.3x peak`, `0.07/stem`, `11 fatigue hours`; "wage not published" where absent, never `$0/day`.
- At 360 px Peak calendar, crew rows and payroll card stack with no horizontal overflow; 44 px hire/rest/pay controls, axe clean with the hire drawer open.

## Player mental model and learnability

- **Prerequisites:** work takes people; people get tired and need protection; new workers are slower; pay is owed regardless.
- **Likely misconception:** more cutters always means more stems. Correction: crew cards show fatigue, skill and qualification capping each cutter's output (`people-desk.tsx:335-372`, `crew-plan.ts:299`).
- **First success:** a peak-day cut completed by a ramped cutter and a delivery marked ready.
- **Teaching order:** delivery first, then hire/ramp, schedule, fatigue/PPE, payroll/filings, cost per cut. Reuse the 14-day ramp hint (`hints.ts:28`) and glossary `fatigue`/`overtime`.
- **Safe practice:** practice mode; hires previewed; rest and training reversible.

## Usability risks

- **Peak premium is a surprise** - prevention: tag on candidate card and preview; recovery: wait-until-off-peak comparison.
- **A ramp read as absence** - prevention: "works at reduced capacity until day N" from `crew-plan.ts:299`; recovery: cut planner's expected output.
- **Fatigue ignored until injury** - prevention: fatigue always visible with rest action (`people-desk.tsx:342-343`); recovery: reassign from crew board (`crew-plan.ts:474`).
- **Cost per cut misread as wage** - prevention: cost line includes hiring, ramp and comp breakdown; recovery: season recap.
- **A cutter row disabled with no visible reason** - prevention: unqualified/off-shift cutter stays listed with "needs training for premium cut" or "off until 14:00"; recovery: train or pick next qualified cutter.
- **A missing wage band read as zero** - prevention: "wage not published", never `$0/day`; recovery: market refresh or rejection reason.

## Emotional experience and pacing

- **Before:** pressure of an approaching peak and responsibility for the people.
- **During:** energetic hands-on coordination; small victories as ramped cutters speed up.
- **After:** pride when deliveries go out; concern when someone is hurt.
- **Peak and ending:** fully staffed peak day with all deliveries ready; the ending is the crew/cost recap. Remove grind and blame: no fatigue penalty without a warning and rest option.

## Juice and feedback moments

- **Peak hire** (level 2): crew row fills and headcount line steps toward need; reduced motion: static row; sound: welcoming note, opt-in.
- **Delivery ready** (level 3, milestone): card checks green with bunch count and window; reduced motion: static check; sound: warm chime, opt-in.
- **Fatigue warning** (level 2): amber chip with hours and rest button; reduced motion: static chip; sound: one low note, opt-in.
- **Payroll settled** (level 2): wage lines settle and deadline ring empties; reduced motion: final lines; sound: soft ledger click, opt-in.

## Open questions

- Should the Peak calendar show exact dates or a probability band?
- Does a student learn cost per cut better from a single number or the breakdown?
- How much crew personality builds attachment without distracting from the cut?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Peak calendar shows bloom peak and headcount against need before any hire.
- [ ] A hire preview states peak premium, ramp length and first-week cost.
- [ ] A cut is bound to a qualified cutter and an unqualified assignment is refused with a reason.
- [ ] Fatigue, PPE and morale each show a state, a word and an action.
- [ ] A delivery shows readiness in bunches and a shortfall action before its window closes.
- [ ] Payroll shows amount owed, cash, deadline and premium separated from wages.
- [ ] Cost per cut shows its breakdown or an honest "components only" state.
- [ ] Candidates, cutters and filings are picked from named lists, not the monospace worker id (`people-desk.tsx:324`).
- [ ] Hire and payroll previews separate premiums and show cash after, ending in a receipt.
- [ ] The desk is keyboard-complete with a visible dismiss, axe-clean, and free of horizontal overflow at 360 px.
- [ ] A test names the ramp rule: a ramped cutter's expected output is lower and the cut planner shows it.

## Core dependencies (out of scope)

- Peak premiums, ramp factors, injury rolls, morale thresholds, comp costs and penalties are engine calibration; the UI displays them (`crew-plan.ts:261-302`).
- Whether a flower cutting task and per-cut labour rate exist is catalog/engine truth; a generic labour path is not proof of a flower loop.
- Florist delivery windows and standing gates are engine truth; if a crew-linked miss cannot be produced, the UI shows the priced shortfall honestly.
- If the engine does not publish cost per cut, the desk shows the components it does have rather than a fabricated rate.
