# Milk components and somatic cell count - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/71-milk-component-scc-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Dairy desk is a genuine milk room that shows tank temperature with engine marks, dump share, SCC, fat and protein, mastitis, milk hold, withdrawal and an ordered milk sale gate, but there is no component/SCC sale ticket, no SCC bands or history, no cold-chain history with action costs, no dry-off economics, and the collect amount has no bounded kg field.

## What the prompt asks for

- **See the tank at a glance:** lactation stage, components, SCC, tank temperature, cooler state, withdrawals and the next action.
- **Run lactation well:** daily milk, milking frequency, the 305-day curve, dry-off timing and economics, and the parlour/robotic prerequisite.
- **Understand components:** fat and protein, the Class III bases, premiums and penalties, and grade thresholds that become lot value and cash.
- **Hold SCC inside the premium gate:** schedule and run a diagnostic, treat mastitis, and know the discount, premium and rejection thresholds.
- **Protect the cold chain:** cool the tank, service the cooler, watch per-tick warming, dump shares and notices, and recover before a Night emergency.
- **Sell honestly:** collect milk in kg, mint a raw lot, and sell only when withdrawal, SCC and temperature gates pass, with the same thresholds at every outlet.
- **Compare strategies:** premium, high-SCC, warm-tank, withdrawn and missed-milking farms by dumped units, price, inventory, cash and NAV.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Tank strip at a glance | partial | partial | no | Temperature gauge with engine marks (`dairy-desk.tsx:154-176`), dump share, lactation, calving, health, SCC, components, hold (`:178-255`); herd milk room repeats it (`animals-desk.tsx:1032-1153`) |
| Lactation card with curve, frequency and dry-off economics | partial | partial | no | Lactation day and calving due rows (`dairy-desk.tsx:189-204`); dry-off verb (`action-catalog.ts:1001-1010`); the engine computes forgone milk and saved feed (`registry-livestock-husbandry.ts:147-192`) but the dialog shows nothing before confirm |
| Components card with bases, premium and grade thresholds | partial | partial | no | Fat/protein rows (`dairy-desk.tsx:225-236`); the desk says the component price is not published (`:257-261`); engine multiplier and grade (`dairy-operations.ts:1225-1277`, `:757-780`) |
| SCC diagnostic, history and threshold bands | partial | partial | no | SCC row (`dairy-desk.tsx:209-214`); milk test verb (`action-catalog.ts:918-925`); health programme kind `scc` (`action-fields.ts:195-201`, `:790-792`) and diagnostic engine (`herd-health.ts:54-131`); no history or bands; glossary `glossary.ts:231-235` |
| Cold-chain card with history and paid action costs | partial | partial | no | Cooler badge (`dairy-desk.tsx:124-134`), cool/service verbs (`action-catalog.ts:551-570`), dump share (`dairy-desk.tsx:179-181`); no temperature history and no cost on the card |
| Milk sale ticket itemized, each line estimate or settled | partial | partial | no | Generic lot wizard (`grain-sale-wizard.tsx:38-120`) plus `estimateSale` (`sale-estimate.ts:35-145`) and `SettlementTicket` (`game-flows.tsx:103-137`); component/SCC adjustments are absent; settled pricing is engine-side (`registry-livestock-sales.ts:326-393`) |
| Withdrawal, SCC and temperature gates identical at every outlet | partial | partial | no | `milkSaleGate` (`dairy-plan.ts:398-499`) and `SaleGateBanner`; engine product gate (`registry-livestock-sales.ts:395-439`); buyer test is "not published"; the temperature row is built from display bands (`dairy-plan.ts:4-17`) |
| Collect kg bounded, unit-labelled and defaulted | no | no | no | Collect verb (`action-catalog.ts:417-426`); `manage_livestock` fields carry no kg (`action-fields.ts:819-829`) |
| Lot picker with litres, grade and age | partial | partial | no | The sale wizard's lot step lists saleable lots (`grain-sale-wizard.tsx:99-118`); milk grade and age are not on the lot |
| Worker skill line on the ticket | no | no | no | Skill factor exists in the engine (`dairy-operations.ts:1426-1435`) but is never shown |
| Season summary by price per litre | no | no | no | `season-recap.ts:163-177` has a herd-value row only |

Legend: yes = a named dashboard surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

## Gaps

- The SCC row is a bare number: no threshold bands (elevated, limit, rejection), no price effect, no history sparkline and no next diagnostic due, even though the glossary says high SCC cuts the price (`glossary.ts:231-235`) and the engine has a limit (`livestock-cohorts.ts:1102`, `dairy-operations.ts:772`).
- Milk sales go through the generic livestock-lot wizard: the component multiplier and SCC discount are settled in the engine (`registry-livestock-sales.ts:326-393`, `dairy-operations.ts:1231-1277`) but the ticket never itemizes them, and the desk admits the component price is not published (`dairy-desk.tsx:257-261`).
- The desk's cold-chain gate is built from the UI's teaching bands, which the code itself says are display-only (`dairy-plan.ts:4-17`, `:457-486`), while the engine's temperature block may never be reachable because the sale path passes a clamped tank temperature (MC-01). The banner can therefore read "Clear" or "Check" without matching the engine decision - a trust gap.
- Collect has no kg field and no tank-space readout; `manage_livestock` only carries head/headCount/housing (`action-fields.ts:819-829`).
- No cold-chain history: the last ticks of tank temperature, the projected dump share and the cost of cooling or servicing are not shown before the paid action.
- No dry-off economics before confirm: the engine returns milk forgone, feed saved and the 60-day dry period (`registry-livestock-husbandry.ts:182-192`), but the dialog preview does not.
- No milk-sale lot detail: grade, age, litres and SCC per lot are not on the lot row, so the player cannot tell a clean lot from a discounted one.
- Worker skill is a hidden multiplier on the realized price (`dairy-operations.ts:1426-1435`); the ticket has no skill line.
- No season summary of milk price, dumped units or SCC - the recap shows herd value only (`season-recap.ts:163-177`).

## Proposed UX

- **Tank strip (top of the Dairy desk):** litres, temperature with a safe band and engine marks, SCC badge with its band word, fat and protein, days to dry-off, withdrawal chip and cooler icon, each with a word and a unit.
- **Lactation card:** days in milk, curve position, milkings per day, and a dry-off suggestion with "milk forgone vs feed saved" as a labelled estimate and a 60-day dry period note.
- **Components card:** fat and protein with their bases, the resulting premium or penalty as a multiplier, the grade threshold line, and the Class III base with its source.
- **SCC card:** the last result with date and skill, threshold bands (premium, discount, rejection), a history sparkline with a table toggle, and the next diagnostic due plus a Run check button.
- **Cold-chain card:** temperature over the last ticks, the projected dump share if it stays warm, and two paid actions with their costs and expected effect; an emergency-cool option when cash is short.
- **Sale ticket:** litres, grade, base price, component adjustment, SCC adjustment, temperature check, fees and net - each line marked estimate or settled, with a skill line and the discount cause written out.
- **Lot picker:** each minted lot with litres, grade, SCC, age and multiplier; the outlet list shows the same gates and price basis on each.
- **Collect field:** a bounded whole-kg field (1 to the milking yield, default the yield) with tank space remaining beside it.
- **Dry-off review:** days in milk, milk forgone, feed saved, dry period and the economics before confirm.
- **Season summary:** price per litre, litres sold, litres dumped, average SCC and a component mix.
- **Empty state:** "No milk in the tank. Milk your herd during the milking window to fill it."
- **Primary flow:** tank strip -> cards -> collect -> sale ticket -> confirm -> settled ticket -> journal line.

## Data and server needs

- Publish the milk grade, component multiplier, SCC discount and per-lot multiplier on each milk lot, or return them in the sale preview details (`dairy-operations.ts:1231-1277`, `registry-livestock-sales.ts:326-393`).
- Add a temperature history and the engine's own gate decision to the dairy view, so the ticket can state how temperature was checked instead of relying on display bands (`dairy-plan.ts:4-17`; MC-01).
- Add `quantityKg` (or the product's unit) to the collect input with the milking yield as its max (`action-fields.ts:819-829`).
- Project SCC bands and the next diagnostic day from the dairy/health readouts (`observe-views.ts:5363-5395`, `protocol.ts:3518-3530`), plus the milk-test history.
- Surface dry-off economics in the preview (`registry-livestock-husbandry.ts:147-192`).
- Keep component derivation, SCC pricing, tank warming, dump shares, grade thresholds and settlement engine-owned; the UI displays their results and never re-prices a load.

## Accessibility

- Keyboard: tank strip -> cards -> dialog -> confirm, with focus trapped and restored (`action-dialog.tsx:137`, `:225-228`).
- No colour-only status: SCC band, temperature and withdrawal each carry an icon and a word (`dairy-desk.tsx:124-145`).
- Units: kg, L, °C, %, days and cents, in tabular figures.
- The temperature gauge has a text summary ("Tank 8 °C · target 4 °C · safe max 7 °C") and the history gets a table toggle.
- Reduced motion removes gauge animation; sound is opt-in.
- 8th-grade copy: SCC, components, dry-off and Class III pricing explained on first use; the glossary has SCC (`glossary.ts:231-235`), lactation (`:195-199`) and withdrawal (`:173-177`).
- At 360 px the tank strip and sale ticket stack in one column with 44 px rows and no horizontal overflow.
- Axe serious/critical clean; every ticket line's accessible name includes whether it is an estimate or settled.

## Player mental model and learnability

- **Prerequisites:** milk comes from lactating cows, quality affects price, and a warm tank spoils milk.
- **Likely misconception:** "More litres always means more money." Components, SCC and temperature set the price per litre. The ticket must lead with net and show each adjustment, and explain the first discounted load on the ticket, not after.
- **First success:** collecting and selling a load with a clean ticket.
- **Teaching order:** tank and milking, a sale, components, SCC and mastitis, the cold chain, then dry-off.
- **Safe practice:** practice herd; the tank can be cooled at any time; a sale is previewed and can be cancelled before commit.

## Usability risks

- **Litres are read as money** - prevention: the tank strip shows price per unit next to litres; recovery: the ticket itemizes the difference.
- **SCC is read as a health score, not a price gate** - prevention: the SCC badge shows the band and the price effect; recovery: the history and diagnostic result.
- **A warm tank is not noticed until the dump** - prevention: temperature and projected dump share are always on the strip; recovery: service or emergency cool, with the cost shown.
- **Trust risk: the sale gate checks a clamped temperature** - prevention: the ticket labels how temperature was checked; recovery: the cold-chain history shows the real tank temperature.
- **A missing component reads as zero fat** - prevention: "not published", never 0%; recovery: the components card lists which bases are available.
- **Sell is disabled with no visible reason** - prevention: the sell button names the failing gate on its face; recovery: the gate chip links to the health board or cold-chain card.

## Emotional experience and pacing

- **Before:** the calm of a good milking routine.
- **During:** attention at the tank and SCC card, a sharp decision when the cooler fails.
- **After:** satisfaction at a premium ticket; annoyance at a discount the ticket explains.
- **Peak and ending:** the first premium load is the peak; the season summary of price per litre is the ending. Remove the feeling of being cheated: every discount has a named cause and a next step.

## Juice and feedback moments

- **Milk collected** (level 2): litres fill the tank gauge and settle on the collected amount; reduced motion: final gauge; sound: a soft milk pour, opt-in.
- **Premium ticket** (level 3): the net counts up line by line and settles; reduced motion: final ticket; sound: a coin settle, opt-in.
- **Cooler alarm** (level 2): a calm amber card with the dump share and two actions; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should SCC be one herd number or per-cow, at each detail level?
- Is the dry-off decision best taught by economics or by a welfare note?
- How much component pricing should the student see before the first sale?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The tank strip shows temperature, SCC band and withdrawal state before a sale.
- [ ] The sale ticket itemizes component and SCC adjustments and marks each estimate or settled.
- [ ] A warm tank shows the projected dump share and the cost of cooling or servicing before the decision.
- [ ] Withdrawal, SCC and temperature gates block the sale identically at every outlet, and the refusal names the release.
- [ ] Worker skill affecting price is a line on the ticket.
- [ ] Dry-off shows its economics before it is confirmed.
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON or product id appears on the tank strip or ticket; the lot is a labelled choice.
- [ ] Collect kg is bounded, unit-labelled and defaulted, with tank space remaining beside it.
- [ ] Every ticket line is marked estimate or settled, and an unpublished component reads "not published", never 0.
- [ ] A disabled sale names its failing gate, and the review shows the whole deal before commitment.
- [ ] At 360 px the ticket has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape returns focus to the tank strip.

## Core dependencies (out of scope)

- Lactation curves, component derivation, SCC pricing factors, tank warming and dump shares, milk settlement and grade thresholds are engine-owned (`dairy-operations.ts:1225-1439`); the UI displays their results.
- The sale path passing a clamped tank temperature so the temperature block is unreachable (MC-01) is an engine issue; until fixed the ticket must state how temperature was checked rather than claim a live gate.
- SCC limits and mastitis progression are engine models (`livestock-cohorts.ts:1072-1137`, `:1603-1617`).
- Dump share and spoilage settlement are engine rules.
