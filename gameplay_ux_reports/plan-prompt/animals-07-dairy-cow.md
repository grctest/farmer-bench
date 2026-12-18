# Dairy cow - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/animals-07-dairy-cow.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - dairy is a strong existing surface: a dedicated Milk room desk, a herd-page Milking tab, a bulk-tank thermometer with engine marks, an ordered six-check milk sale gate, SCC/mastitis/components/withdrawal readouts and curated verbs for cooling, mastitis treatment, dry-off and milk testing. The daily loop the prompt centres on is not assembled: there is no 2x/3x schedule control, no four-part TMR picker, no 305-day lactation / 60-day dry calendar, no graded milk-check preview or receipt, and the HPAI hold has no banner. Newly noted this run: `dairy-plan.ts:17-19` uses **teaching** bands of 4.5 °C / 10 °C on the gauge while the engine marks are ≤4 °C OK and ≥9 °C full dump (`dairy-plan.ts:8-13`), and the sale gate's last check is `not-published` because residue and antibiotic screens run only at settlement (`dairy-plan.ts:508-514`) - so a player cannot preview the net check before shipping.

## What the prompt asks for

- Make the daily rhythm the core: milk, cool, ship, watch SCC.
- Teach the tank as a real object: near 3 °C good, 4 °C safe max, 9 °C full dump, warming each tick.
- Make the TMR a complete recipe: hay, silage, grain, mineral; missing any cuts yield and health.
- Connect mastitis and milking frequency: 3x labour and hazard versus gentler 2x.
- Teach the lactation calendar: 305-day lactation, 60-day dry, dry-off at day 245, then rebreed.
- Show the milk check honestly: grade, components, SCC band and every dock.
- Dairy barn card, Herd detail screen, bulk-tank HUD widget, daily milking suggestion and milk-check inbox card.
- Manual livestock/tank tools; AI cockpit milking/dry-off/breeding/treatment calls and milk-check outcome.
- Ship dialog showing litres, grade band, component estimates, SCC dock and net check before → after as an estimate, with temperature and withdrawal state in the same block.
- Three separate withdrawal clocks (injectable, feed, milk discard) and a plain WITHDRAWAL / TEMPERATURE / SCC block reason.

## Current UX support

Legend: yes = rendered end to end; partial = a value or shell exists; no = nothing reaches the screen.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dairy as a distinct herd family with tabs | partial | partial | partial | `speciesModule` dairy tabs incl. `milking`, `grazing`, `breeding`, `sellable: true` (`herd-plan.ts:1057-1072`) |
| Buy 6-40 cows / bind a tank | partial | yes | yes | Catalog `6-40`, 200000¢/head, 305 d lactation (`animals.json`); `bind_tank` verb (`action-catalog.ts:545-553`); shop card (`shop-dialog.tsx:345-393`) |
| Milk room desk / Milking tab | yes | yes | partial | `DairyDesk` (`dairy-desk.tsx:307-420`); `MilkingPanel` (`animals-desk.tsx:1133-1255`) |
| Tank gauge with 3/4/9 marks and dump risk | partial | n/a | n/a | `TankThermometer` with target/safe-max/full-dump marks (`animals-desk.tsx:1100-1130`, `dairy-plan.ts:47-63`); gauge teaching bands are 4.5/10 (`dairy-plan.ts:17-19`) |
| Milkings done/due/missed and SCC | partial | partial | partial | `parlour` rows (`animals-desk.tsx:1202-1224`), `MetricGauge` SCC in `dairy-desk.tsx:210-215`; `scc` null reads "not published" |
| 2x / 3x schedule control with labour/hazard trade-off | no | no | no | No schedule picker; `milkingsPerDay` is published (`foundation.ts:708`) but never rendered |
| Four-part TMR picker with stock on hand | partial | partial | partial | `RationCard` completeness % (`animals-desk.tsx:567-666`); `rationReadout` components/missing (`herd-plan.ts:1527-1528`) |
| Mastitis detection + treatment + withdrawal | partial | partial | partial | `dairy-treat-mastitis` (`action-catalog.ts:575-584`), mastitis cases row (`animals-desk.tsx:1219-1222`), withdrawal text (`dairy-desk.tsx:65-82`) |
| Three separate withdrawal clocks | no | no | no | One `DairyWithdrawal` with product/days/ticks/blocked (`dairy-plan.ts:82-106`); no injectable/feed/milk-discard split |
| Dry-off at day 245 / 305-day + 60-day calendar | partial | partial | partial | `dairy-dry-off` verb (`action-catalog.ts:1005-1014`), lactation-day and calving-due rows (`dairy-desk.tsx:190-205`); no 305/60 calendar or dry-off due chip |
| Milk sale gate with plain reasons | yes | yes | partial | `milkSaleGate` six checks (`dairy-plan.ts:402-520`), `SaleGateBanner` (`sale-gate-banner.tsx:48-141`) |
| Ship-milk preview: grade, components, SCC dock, net | no | no | no | Buyer residue test is `not-published` ("screens run at settlement") (`dairy-plan.ts:508-514`); no net-check preview |
| Milk-check receipt in dialog + inbox | no | partial | partial | Generic receipt (`action-dialog.tsx:1043-1110`); no grade/components/dock line item card |
| HPAI hold banner | no | no | no | No hold banner on the dairy desk or herd page |
| Disabled action reason visible | partial | n/a | n/a | Buttons use `title={action.reason ?? action.description}` (`dairy-desk.tsx:403-405`) - hover/focus title, not in the accessible name |
| Empty state with starter guidance | partial | n/a | n/a | "No milking herd yet. Buy dairy cattle in the Shop; bind a bulk tank before the first milking." (`dairy-desk.tsx:22-23`) |

## Gaps

- **The tank's teaching bands disagree with the engine marks.** `TANK_BAND_COOL_MAX_C = 4.5` and `TANK_BAND_WARM_MAX_C = 10` (`dairy-plan.ts:17-19`) while the engine treats ≤4 °C as cooling OK and ≥9 °C as a full dump (`dairy-plan.ts:8-13`); the gauge's own caption admits the bands are "display guidance, not engine limits" (`dairy-desk.tsx:171-174`). A player watching a "warm" band at 6 °C may not know the dump threshold is 9 °C until it is too late.
- **No shipping preview.** `milkSaleGate` marks the buyer residue test `not-published` with "residue and antibiotic screens run at settlement" (`dairy-plan.ts:508-514`), and the observation says the component price is settled at the outlet (`animals-desk.tsx:1249-1252`). There is no litres → grade → components → SCC dock → net block to show before `Ship`.
- **No net-check receipt.** The generic receipt lists tool lines (`action-dialog.tsx:1043-1110`); the prompt's ticket with grade, fat/protein, SCC, base price, each dock, net and tank reset does not exist.
- **No 2x/3x choice.** `milkingsPerDay` is published by the engine (`foundation.ts:708`) but not rendered, so the labour-versus-mastitis trade-off is invisible and the daily rhythm has no control.
- **TMR is a percentage, not four slots.** `RationCard` shows completeness % and a missing list (`animals-desk.tsx:609-660`); `rationReadout` has `components`/`missing`/`forbidden` (`herd-plan.ts:1527-1534`) but no per-component stock or picker.
- **Withdrawal clocks are collapsed.** One `DairyWithdrawal` object with `product`, `daysRemaining`, `ticksRemaining`, `blocked` (`dairy-plan.ts:82-106`); the three clocks the prompt requires are not modelled in the view.
- **No lactation calendar.** Lactation day and calving due are rows (`dairy-desk.tsx:190-205`); there is no 305-day curve marker, dry-off-at-245 chip or 60-day dry period.
- **No HPAI hold.** The glossary covers biosecurity (`glossary.ts:214`) but the dairy desk has no isolation banner.
- **Disabled reasons use `title`.** `dairy-desk.tsx:403-405` sets `title={action.reason ?? action.description}`; a touch or screen-reader user gets the `aria-label` only, which omits the reason.
- **Raw tool names in sale remedies and alerts.** `milkSaleGate` supplies remedies such as `manage_dairy` and `get_dairy_status` (`dairy-plan.ts:455,468,487`), which `SaleGateBanner` prints verbatim when no action resolves (`sale-gate-banner.tsx:116-127`); tank alerts say "call manage_dairy action=cool_tank" (`observe-alerts.ts:1815-1821`) and are printed verbatim (`evidence-lists.tsx:183`).

## Proposed UX

Keep the two existing surfaces - **Milk room desk** and **herd-page Milking tab** - and add a Milk-check dialog. Reuse **MetricGauge/thermometer**, **SaleGateBanner**, **RationCard**, **action dialog**, **inbox**, **crew panel**, **work orders** and **Records**.

- **Herd tile**: `Dairy · 24 cows · tank 6.2 °C · SCC 180k · day 142 in milk` with a dump-risk or withdrawal chip; one tile.
- **Tank widget (HUD)**: thermometer with the engine's three marks - target ~3 °C, safe max 4 °C, full dump 9 °C - and a band word from the published reading, never a rounded integer. `Cool` and `Ship` are 44 px actions, not hover-only. The teaching band (4.5/10) can stay as a secondary tutor line explicitly labelled "teaching guide" (`dairy-plan.ts:17-19`).
- **Milking tab**: a 2x / 3x schedule control with labour hours and mastitis hazard beside each option; today's litres and a tank link; `Milkings` row already exists (`animals-desk.tsx:1202-1208`) and can carry the chosen schedule from `milkingsPerDay`.
- **Feed tab**: four-slot TMR picker (hay, silage, grain, mineral) with stock on hand, intake and water demand, and a heat-intake note; `rationReadout` provides completeness and missing names (`herd-plan.ts:1527-1530`).
- **Breeding tab**: days in milk, dry-off-due chip at the right day, gestation countdown, calving history and a Wood-curve lactation chart with a text summary and data table.
- **Health tab**: mastitis cards with an SCC trend and **three separate withdrawal rows** (injectable, feed, milk discard), each naming the treatment that started it and its own end time. HPAI hold is a persistent banner with days remaining.
- **Ship dialog**: litres bounded by tank contents, grade band, component estimates, SCC dock, temperature state and withdrawal state in one block, and cash before → after as an estimate. Every block reason is plain: WITHDRAWAL / TEMPERATURE / SCC, each with its enabling action.
- **Receipt**: the milk check on screen as a ticket - grade, fat %, protein %, SCC, base price, each dock, net and a tank-reset line - with `View inbox card` as the next action; also lands in the inbox.
- **Crew**: milking, feeding, tank checks and health observation as work orders with 2x/3x labour difference; the robotic milker is a machine card that never hides the manual action.

## Data and server needs

- Publish grade, component percentages, SCC band, base price and dock lines in a ship-milk preview; currently the buyer test and component price are settlement-only (`dairy-plan.ts:508-514`, `animals-desk.tsx:1249-1252`).
- Publish a milkings-per-day schedule with labour hours and mastitis hazard; `milkingsPerDay` exists (`foundation.ts:708`) but the view omits it.
- Publish three withdrawal clocks with type, remaining time and originating treatment; the current view has one object (`dairy-plan.ts:82-106`).
- Publish a lactation-calendar forecast (dry-off due day, 60-day dry period, rebreed window) and an HPAI hold state with days.
- Pair sale-gate remedies with plain labels (`sale-gate-banner.tsx:116-127`) and strip raw tool names from alert text (`observe-alerts.ts:1815-1821`, `evidence-lists.tsx:183`).
- Include the disabled reason in the button's accessible name, not only `title` (`dairy-desk.tsx:403-405`).
- Redaction: grade and net are estimates until settlement; buyer identity is a plain name; SCC is a herd-level band beside the price effect.

## Accessibility

- Keyboard path map → barn → tabs; the ship-milk dialog traps focus and returns it.
- Tank temperature is text ("6.2 °C - warm, dump at 9 °C") plus the gauge, never colour alone (`evidence-lists.tsx` label pattern); the gauge's `role="img"` name already includes marks (`animals-desk.tsx:1108-1109`).
- Components, prices and SCC use tabular figures with units; the lactation chart has a text summary and data table.
- Reduced motion disables the milk-flow animation; the grade stamp is static.
- 360 px: tank widget and milk-check lines wrap without horizontal overflow; `Cool` and `Ship` are 44 px and never hover-only.
- Axe clean for serious/critical on the dairy screen and ship dialog; the gauge's accessible name states the temperature and band, not a colour.

## Player mental model and learnability

- **Prerequisites:** the student knows milk is produced daily, must be kept cold and is sold on quality.
- **Likely misconception:** the tank stays cold on its own. It warms each tick without cooling, so the widget must show the 3/4/9 marks and the dump risk as a live state.
- **First success:** milk the herd, ship one milk check and see the tank reset with grade, components and net pay.
- **Teaching order:** milking rhythm → tank temperature → TMR components → SCC/mastitis → dry-off and the lactation calendar.
- **Safe practice:** the guided chain `Buy cows → Ship first milk check → Keep the tank cold` before 3x milking and dry-off unlock.

## Usability risks

- **Letting the tank reach 9 °C** - prevention: the gauge shows the engine dump mark and a dump-risk band before it; recovery: `Cool` plus the dumped-milk line in the journal.
- **Shipping under withdrawal** - prevention: the ship dialog names the blocking clock and its hours; recovery: the three-clock card shows each remaining time.
- **Mixing up withdrawal clocks** - prevention: injectable, feed and milk-discard are separate rows; recovery: each row states its own end time.
- **Trusting SCC as a vague number** - prevention: an SCC band with a plain label beside the price effect; recovery: the milk check shows the dock as a line item.
- **Three clocks collapsed into one** - prevention: separate rows (`dairy-plan.ts:82-106` is the current single object); recovery: each expands to its treatment.
- **Temperature rounded past the safe maximum** - prevention: one decimal and a band label, never a rounded integer; recovery: the dump event names the temperature reached.

## Emotional experience and pacing

- **Before:** rhythm and responsibility - animals that need you twice a day.
- **During:** steady focus with a recurring twinge at tank temperature and SCC trend.
- **After:** a clean milk check is quietly satisfying; a refused load is a fair, explained setback.
- **Peak and ending:** the milk check landing in the inbox is the daily peak and ending; the rhythm is the long arc. Remove panic - the gauge must warn before dump temperature.
- **Feeling to remove:** the uncertainty of "component price settled at the outlet" (`animals-desk.tsx:1249-1252`) at the moment of shipping.

## Juice and feedback moments

Guided Farm default level 2; decision surfaces level 1; outcomes level 2.

- **Milking** (level 2): litres flow into the tank gauge; reduced motion: numeric litres update; sound: soft churn, opt-in with visual twin.
- **Milk check** (level 2): the inbox card stamps the grade and net rolls; reduced motion: final figures; sound: none.
- **Tank cooling** (level 1): the thermometer settles toward 3 °C with a "good" label; reduced motion: instant value; sound: none.
- **Mastitis detected** (level 1): a health card appears with the cow and discard clock; reduced motion: same; sound: none.

## Open questions

- Is twice-daily milking too repetitive over a long run, and should the rhythm compress?
- Do students understand SCC as a herd-level penalty or a cow-level disease before the first refused load?
- Should the dump consequence be reversible once, as a lesson, before it becomes permanent?

## Acceptance criteria

- [ ] A student can milk, cool, feed, treat and ship milk without reading JSON or a tool name.
- [ ] Milking, treatment and shipping show a preview and confirmation.
- [ ] The milk check and its docks appear in the journal/inbox and are inspectable.
- [ ] The tank gauge shows target/safe-max/full-dump marks and the dump consequence.
- [ ] The TMR shows all four components as required.
- [ ] Mastitis and SCC are visible and drive the price before shipping.
- [ ] All three withdrawal clocks are shown separately.
- [ ] A blocked shipment names WITHDRAWAL / TEMPERATURE / SCC in plain language.
- [ ] Dry-off at the right day is prompted and its consequence explained.
- [ ] Milk, calf and cull-cow sales are distinct.
- [ ] Manure is visible and usable.
- [ ] Every number is bounded, unit-labelled and formatted; net is an estimate until settlement.
- [ ] The ship dialog shows tank state, withdrawal and SCC beside the choice plus cash before → after before commitment.
- [ ] The milk check ends on an in-dialog receipt listing every dock, and also lands in the inbox.
- [ ] A blocked shipment names the reason in plain words with the enabling action.
- [ ] A test would fail if the tank stopped warning before 9 °C or a withdrawal clock stopped blocking shipping.

## Core dependencies (out of scope)

- Lactation curves, mastitis probabilities, SCC price bands and component yields are engine calibration.
- Class III and component prices are catalog/engine market truth.
- HPAI hold and withdrawal durations are engine compliance rules.
- Heat and cold stress come from the weather system; the UI displays the signal.
