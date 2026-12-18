# Information-ROI farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/09-information-roi-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md`. Static analysis only; no Playwright run.

## Verdict

Partially supported. The Info desk is a real workbench: it prices the subscription shelf and the advisor catalog, keeps advice reads with age, confidence, lag, source price and a settlement check, and shows forecast skill and strip-trial intervals. But the ROI loop the prompt describes does not exist. There is no information shop, no advice-only value strip, no receipt with a used-in line, no purchase-to-decision trail, and no season ledger that reads spend against a settled delta, a baseline run or an explicit "ROI not computed". The one information purchase with a field-card entry point - sensors - opens a generic specialist form whose sensor picker is fed from installed devices rather than the sensor catalog, so the first purchase is also the hardest one.

## What the prompt asks for

- An Info shop where each purchase shows its price and the kind of decision it can inform.
- A value estimate that is clearly descriptive and cannot spend money.
- A chain from purchase to result to decision to settlement.
- A season ledger that can be read against a baseline run of the same seed.
- The economics taught honestly: some information pays, some does not.
- An honest "return not computed" state instead of a zero or a dash.
- A purchase receipt with price, day, output summary and a "used in" line.
- A decision trail on the field card whose links are clickable.
- Empty and unavailable states, a preview before commitment and a receipt after.
- Brief Manual forms for the information tools and an AI-cockpit brief showing each purchase, its output, the decision it touched and the settled delta.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Info shop: priced cards for sensor, subscription, scouting, trial, each with "what it can inform" | partial | partial | no | Subscription shelf and Source catalog price plans and advisors (`info-desk.tsx:1551-1619`, `1689-1788`); sensor/scout/trial appear only as specialist buttons (`info-desk.tsx:2179-2204`) with no price; the Farm shop has no information tab (`shop-dialog.tsx:17-32`); Manual lists every tool and schema but no price (`PlayScreen.tsx:794-845`) |
| Value estimate: descriptive, advice-only, separate from Buy | partial | no | no | `get_value_of_information` is read-only and badged "Read-only check" (`action-dialog.tsx:98-104`, `302`), but its nested output is dropped by the inbox projection (`manager.ts:337-351`) and no advice-only strip exists (`language.ts:383` is defined and unused); Manual shows only tool name/code/message in Last turn (`PlayScreen.tsx:659-700`) |
| Deal preview: price, cash after, expected output before commitment | no | no | no | No summary lines for information actions (`action-summary.ts:466-484`); `observe` has no dry run (`registry.ts:235-247`); Review says there is no preview (`action-dialog.tsx:516-521`); Manual's Preview effect returns nothing for observe (`PlayScreen.tsx:859-873`) |
| Purchase receipt: item, price, day, output summary, used-in | partial | partial | no | Receipt stage exists (`action-dialog.tsx:1043-1133`), but details are scalar-only (`manager.ts:337-351`), the banner prints raw cents (`outcome-banner.tsx:596-608`), and no used-in field exists |
| Purchase -> decision -> settled delta trail | no | no | partial | No tagging anywhere; Decision trace groups calls by round without outcomes (`decision-trace-panel.tsx:115-169`); the advice check is forecast-level (`info-desk.tsx:1936-1970`) |
| Season ledger: spend vs settled outcome per purchase | partial | partial | partial | Integrity advisory ledger says "settled delta not published" (`integrity-desk.tsx:946-1035`); Finance shows NAV buckets (`finance-desk.tsx:1432-1453`); the season recap has no information enterprise (`season-recap.ts:26-33`) |
| Baseline comparison of the same seed | no | no | partial | Compare aligns two runs by day and reports seed match (`CompareScreen.tsx:123-204`; `routes/runs.ts:950-953`), but compares NAV/cash, not information spend |
| Honest "ROI not computed" state | partial | no | partial | Advisory ledger badge "settled delta not published" (`integrity-desk.tsx:961-968`); no per-purchase state, and the word ROI appears nowhere in the frontend |
| Filter the ledger by spend, outcome or not computed | no | no | no | No information ledger; the journal filter is category-only (`journal-panel.tsx:117-127`) |
| Sensor purchase from the field card uses the catalog | partial | no | no | Field card and selected entity open `buy_sensor` with the field prefilled (`field-desk.tsx:1653-1669`; `selected-entity.tsx:181-191`), but `sensorId` options come from installed device records (`entity-options.ts:405-442`) while the tool expects `SENSOR_CATALOG` ids (`info-economy.ts:283-296`) |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

Resolved since the last run: none of the previous report's gaps is fully closed. The old report's picture is too pessimistic in one place: it treated the sensor purchase as a specialist fallback reachable only from the tool list, while the Field desk and the selected-entity card now carry "Buy a sensor for this field" / "Replace the expired sensor" / "Install a sensor" buttons that prefill the field (`field-desk.tsx:1653-1669`, `selected-entity.tsx:96-104`, `181-191`). The value-estimate separation, the receipt with a used-in line, the decision trail, the season ledger, the baseline column and the "ROI not computed" state are still absent, and each is re-verified below.

- **[Critical] The sensor purchase form cannot name what is for sale.** `buy_sensor` resolves `sensorId` against `SENSOR_CATALOG` (`info-economy.ts:283-296`; catalog `info-sensors.ts:34-95`), but the dialog field is built by the generic entity-option path, which groups records of kind `sensor` and offers their record ids (`entity-options.ts:405-442`, alias at `466-479`). Those records are installed devices whose id is `SEN-...` while the catalog model sits in a separate `sensorId` field (`info-records.ts:28-47`). After one install the select offers the device you already own; before any install it is a plain free-text id with no hint, because `sensor` is not one of the entity words (`action-fields.ts:89-130`) and the empty-entity hint only fires for recognised families (`action-catalog.ts:2136-2141`). No frontend file imports `SENSOR_CATALOG`, so no model name, price, install hours or noise figure is ever shown before buying.

- **[High] There is no Info shop, and the purchase entries that do exist are scattered and unpriced.** The Info desk ends in a flat Quick actions button row (`info-desk.tsx:2179-2204`) built by regex (`1201-1212`); `INFO_TOOL` (`30-31`) does not match `scout_field_visit`, which is filed under Pests instead (`office-dialog.tsx:163-167`). The HUD "More tools" button (`GameScreen.tsx:842-849`) opens the generic tool index with raw tool names and field counts (`tool-index-dialog.tsx:41-51`), and the Farm shop sells no information (`shop-dialog.tsx:17-32`) even though the Info desk empty state says "Buy one from the Shop" (`info-desk.tsx:1432-1435`). No card carries a price, owner-hours chip or "can inform" line.

- **[High] The value-of-information readout never reaches the player as readable advice.** `get_value_of_information` returns a nested portfolio - sensor, subscription, scouting and trial arrays plus `forecastCalibration` and `pricing` objects (`info-value.ts:134-210`). The inbox keeps only primitive top-level details (`manager.ts:337-351`) and its text is the envelope dump (`manager.ts:318-335`, `197-229`); on the action receipt the same payload produces no detail rows, so the player sees `ok`/`code`/`data: {…}`/`stateHash`/`navCents` and nothing about what the next purchase would buy. The tool description says "This is descriptive only" (`info-value.ts:84-85`), but no surface renders that estimate next to a Buy control.

- **[High] No information purchase previews its deal.** `actionSummaryLines` has no case for `buy_sensor`, `subscribe`, `scout_field_visit`, `run_strip_trial` or `get_value_of_information` (`action-summary.ts:466-484`), so the dialog's "The deal" block is skipped for all of them (`action-dialog.tsx:752-785`); `observe` is not a dry-run domain (`registry.ts:235-247`), so Review cannot preview either and says so (`action-dialog.tsx:516-521`). The player never sees price, cash after, expected output or owner hours before pressing "Do it" - even though the subscription shelf already knows the plan price (`info-desk.tsx:1574-1576`).

- **[High] The receipt is a raw envelope, not a purchase receipt with an output and a used-in line.** `ToolReceipt` formats settlement keys as money (`settlement-preview.ts:37-49`, `120-127`), but the `OutcomeBanner` under it prints every detail as `String(value)` (`outcome-banner.tsx:596-608`), so one receipt reads both "Cost $240.00" and "Cost cents 24000". Details are scalar-only (`manager.ts:337-351`), so `subscribe` loses term, expiry and covered sources, `run_strip_trial` loses its estimate, and `scout_field_visit` returns only two multipliers (`info-economy.ts:780-784`) - no cost, field, focus or note. The inbox badge is the raw tool name (`journal-panel.tsx:533`; `history-desk.tsx:331-332`), and nothing anywhere carries a used-in line (no `usedIn` or "used in" in `_astro` or `_elysia`).

- **[High] No purchase can be tagged to a decision, so no chain reaches a settled delta.** There is no tag control, link store or used-in field. The nearest surfaces are the advice settlement check (`info-desk.tsx:1936-1970`), which joins an advice read to a resolved forecast outcome (realized value, error, band hit), the Integrity advisory ledger (`integrity-desk.tsx:946-1035`), which prints "settled delta not published" and points back to the Info desk, and the AI Decision trace (`decision-trace-panel.tsx:115-169`), which groups tool calls by round without results. A purchase and its NAV movement are visible in separate places (inbox NAV at `journal-panel.tsx:541-545`, ledger postings at `integrity-desk.tsx:536-564`) but never joined.

- **[High] There is no information season ledger, baseline column or per-purchase "ROI not computed".** The Info desk tabs are Inbox / Notebook / Sources & plans / Skill & value / Desk settings (`info-desk.tsx:1224-1229`) - no ledger. The season recap has no information enterprise (`season-recap.ts:26-33`, `804-817`) and its money rows are cash/NAV only (`season-recap.ts:195-257`). Compare can align two runs and states the seed match (`CompareScreen.tsx:123-204`; `routes/runs.ts:950-953`), but it compares NAV/cash rather than information spend, and it requires pasting two run refs (`CompareScreen.tsx:66-103`). The only honest non-publication is the Integrity advisory ledger badge "settled delta not published" (`integrity-desk.tsx:961-968`) - not per purchase, not in the Info desk, and it never says ROI.

- **[Medium] Purchase guards arrive only after the money is committed.** `choiceIssues` has no affordability or duplicate check for information actions (`action-catalog.ts:2529-2623`), and no summary line subtracts the price from cash, so Buy stays enabled when cash is short. The engine's `DUPLICATE_SENSOR`, `ALREADY_ACTIVE` and `INSUFFICIENT_FUNDS` responses (`info-economy.ts:339-377`, `515-544`, `664-674`, `1012-1026`) arrive after confirmation; the shortfall is then shown as raw `requiredCents`/`cashCents` in the outcome banner (`outcome-banner.tsx:596-608`). The dialog does stay open, matching the recovery half of the prompt's failure case (`GameScreen.tsx:432-448`).

- **[Medium] The advisor price is displayed but not actionable, and a read's price is buried.** The Source catalog shows accuracy, bias, cost and lag per source (`info-desk.tsx:1689-1788`), but a row has no Request-advice button; the only request-advice entry is the generic quick action (`2179-2204`) whose form does not prefill the source. On an advice read the source price sits inside the collapsed "Published detail" (`1889-1930`, price at `1906-1913`), while the card face shows topic, age, confidence and the estimate (`1834-1878`). The player has to remember which advisor cost what.

- **[Medium] Touch targets are 24-32 px, well under 44 px.** The shared Button is h-6/h-7/h-8 for xs/sm/default (`button.tsx:23-29`); the Info desk uses `size="sm"` for Subscribe (`info-desk.tsx:1592-1613`), the record-list buttons (`1284-1298`), Evidence (`1863-1869`) and every quick action (`2185-2196`). No Buy or Tag target exists to measure, and the controls that stand in for them are already below the prompt's 44 px requirement.

- **[Medium] Several Info tables have no horizontal-overflow strategy at 360 px.** The Source catalog is a five-column table (`info-desk.tsx:1696-1782`) and the read-band table is four columns (`1358-1407`), both in plain full-width blocks with no scroll wrapper; only the sensor list is wrapped in `overflow-auto` (`1437`), and Compare wraps its chart explicitly (`CompareScreen.tsx:153`). Actual overflow at 360 px is unverified static, but a long source id in a five-column row has nothing to scroll in.

- **[Low] Raw ids and tool names still appear on player surfaces.** Desk settings prints record ids in monospace with a Copy-id button (`info-desk.tsx:1292`, `1324-1334`), an advice read prints its `sourceId` in monospace (`1835-1837`), the inbox badge prints `entry.tool` (`journal-panel.tsx:533`), and the tool index prints `action.toolName` (`tool-index-dialog.tsx:41-43`).

- **[Low] Nothing teaches or automates the information purchase.** The tutorial steps include wildlife scouting but no information purchase (`tutorial.ts:147-153`); the worker task wizard offers `scouting_transect` but not the paid visit or trial setup (`worker-task-wizard.tsx:21`); the automation plan has no information entries; and the Info tab has no KPI header because `KPI_TABS` excludes it (`office-dialog.tsx:302-307`). The prompt's new-player step - "one cheap scout purchase with a simple receipt" - has no home.

## Proposed UX

- **Info shop** as one section of the Info desk (not a new desk): four purchase cards - sensor, subscription, scouting visit, strip trial - each with a price tag, an owner-hours chip, an output thumbnail and a "can inform: spraying / planting / irrigation / selling" line. A separate strip below is labelled **"Advice only - does not buy anything"**, carries the value-of-information summary and has no Buy control.
- **Value-of-information sheet** just above that strip: one row per sensor model (name, price, install hours, noise ×), per subscription (price, term, covers, lag), per field scouting option (cost/visit, hours, precision) and per trial (cost, design), each with an "Open" link to its purchase form and a verdict cell that reads "not computed - <reason>" when the engine publishes no number. It never spends.
- **Purchase dialog**: item name and field, price, cash after purchase, expected output labelled *expected*, the decisions it can inform, and a duplicate/already-active notice. Review then Do it. The advice sheet stays visibly outside this block.
- **Purchase receipt** in the inbox: for a sensor, the device name, field, settled price, install hours, noise before/after and lifetime; for a subscription, plan, price, term, expiry day and covered sources; for a scout, field, focus, price, hours, noise multiplier and a link to the note; for a trial, field, varieties, cost, replicates and first result day. A **Used in** line fills as decisions are tagged.
- **Tag a decision** on the receipt: a field picker plus a recent-decision select (spray, fertilise, plant, sell, irrigate), defaulting to the most recent untagged decision on that field. Tagging writes a link, returns a receipt line naming the decision and the purchase, and can be undone.
- **Decision trail** on the field card and the receipt: "scout note -> sprayed field 2 -> yield delta +$X settled", each link opening its record.
- **Season ledger** in the Info desk and a compact block in the season recap: columns Purchase, Price, Decisions touched, Settled delta, Verdict; filters Spend / Outcome / Not computed; a Baseline column only when a same-seed run is loaded, otherwise every row prints "ROI not computed - <why>" in words. A "what you got back for what you spent" caption explains ROI once.
- **Primary flow:** browse the shop -> read the advice-only sheet -> buy -> open the receipt -> tag the decision it informed -> read the ledger at season end.
- **Empty state:** "No information purchased this season. The shop opens after the first cash day." **Unavailable state:** "The game cannot compute a return for this purchase. The receipt and the decision trail are still shown."

## Data and server needs

- Project the sensor catalog into `desks.information`: `SENSOR_CATALOG` (id, name, cost, install hours, coverage, noise, lifetime) is not in the Info slice today - `observe.ts:4125-4136` lists only noise and advice-read fields, while `availableSubscriptions` (`observe.ts:4145-4152`) and `adviceSources` (`4157-4166`) show the shape to copy. Add per-field scouting cost (`scoutingCostCents`/`scoutingOwnerHours`) and trial pricing.
- Expose `get_value_of_information`'s `pricing` and portfolio as a typed slice (`info-value.ts:173-208`) instead of nested inbox data, so the value sheet can render rows and enabling tools.
- Add a purchase-to-decision link store (or a journal entry kind) keyed by purchase id and decision ref, and aggregate it by purchase for the ledger. This is a server projection, not a UI guess.
- Settled delta comes from engine settlement; the UI must never compute its own return. The advisory ledger already refuses to invent one (`integrity-desk.tsx:961-968`).
- Reuse the existing same-seed grouping for the baseline column: `routes/runs.ts:950-953` already computes `sameSeed`, and Compare already aligns series by day.
- Observe-domain dry-run support is a registry decision (`registry.ts:235-247`); a deal preview can be built from catalog data without it.

## Accessibility

- The ledger is a real table with a caption and row/column headers; the existing read-band and sensor tables show the pattern (`info-desk.tsx:1358-1407`, `1438-1497`).
- Spend and outcome share one currency format; a missing return is the words "not computed", never a dash or $0.
- The decision trail is a list of links, not a drawn diagram only.
- Reduced motion: the global stylesheet already handles `prefers-reduced-motion` and `data-motion` for `fb-rise`/`fb-fanfare` (`global.css:216-267`); the trail should add no animation under either.
- After tagging a decision, focus returns to the receipt; `useFocusTrap` is the house pattern (`action-dialog.tsx:166`, `season-recap.tsx:116`).
- "ROI" is explained once as "what you got back for what you spent"; the information glossary category currently has rumour, reliability band, knowledge flag and town event (`glossary.ts:924-954`) and no ROI entry.
- At 360 px the shop cards and ledger stack (ledger becomes definition rows per purchase) with no horizontal overflow; Buy and Tag are 44 px targets; axe reports no serious or critical violations with the buy dialog open.

## Player mental model and learnability

- **Prerequisites:** information costs money, and a decision can be better or worse informed.
- **Likely misconception:** "better information always pays for itself." The ledger must be able to show a purchase that changed nothing - and the advisory ledger's honest "settled delta not published" is the right tone for the case where the engine cannot say.
- **First success:** buying one scout and tagging the decision it informed. Today the first sensor buy is blocked by a picker of installed devices, and the value read returns an envelope dump, so the first success is out of reach.
- **Teaching order:** what is for sale -> what it costs -> what it returned -> which decision it touched -> what the season settled.
- **Safe practice:** Practice mode exists (`PlayScreen.tsx:147`, `435-438`) but loads no fixed information budget and no baseline run for comparison.

## Usability risks

- **The sensor picker looks like a choice but offers the devices you already own** - prevention: feed it from `SENSOR_CATALOG` with names and prices; recovery: if an invalid id is submitted, the engine's `UNKNOWN_ID` lists the available ids (`info-economy.ts:288-295`), but the UI should turn that into a catalog picker, not a raw list.
- **A descriptive estimate is mistaken for a purchase or a promise** - prevention: it sits in a separate strip labelled "advice only - does not buy anything"; recovery: the Buy button is the only spending action.
- **A purchase looks free because the cost is buried** - prevention: price on the card and in the dialog; recovery: the ledger itemises every spend and the receipt repeats the settled price.
- **The trail takes credit for unrelated outcomes** - prevention: only player-tagged links count, and the ledger separates touched decisions from settled delta; recovery: a link can be removed.
- **A missing return is read as zero or break-even** - prevention: the ledger prints "not computed" in words, never $0 or a dash; recovery: the receipt opens the raw numbers.
- **A computed ROI looks more certain than it is** - prevention: the ledger shows the sample and the baseline, or says not computed; recovery: the receipt opens the raw numbers.

## Emotional experience and pacing

- **Before:** the gambler's caution of spending on something intangible - the shelf shows a price but the buy dialog shows no deal, so the caution has nothing to resolve against.
- **During:** the detective work of connecting a note to a decision - currently impossible, because the note, the decision and the settlement live on three different surfaces.
- **After:** satisfaction when the chain closes, and a useful shrug when it does not - the settlement check on an advice read gives the shrug, but no purchase gets the satisfaction.
- **Peak and ending:** the peak should be a cheap scout that changes a big decision; the ending should be a ledger that reads like a season of good and bad bets. Today the ending is a season recap with no information row at all.

## Juice and feedback moments

- **Receipt arrives** (level 1): a paper slip lands in the inbox with the price stamp; reduced motion: it appears; sound: none.
- **Decision tagged** (level 2): one link in the trail snaps into place; reduced motion: the link appears in order; sound: a soft click, opt-in.
- **Season ledger closes** (level 3): the final column settles with a quiet stamp; reduced motion: static; sound: a short closing chord, opt-in.

## Open questions

- Should the baseline comparison be a separate run the player starts, or a saved reference loaded into Practice?
- Do students tag decisions themselves, or should the game infer the link from the action a note enabled - and what happens when the inference is wrong?
- Is a season-level ROI enough, or does each purchase need its own verdict (the prompt's "some information is worth it, some is not" suggests per-item)?

## Acceptance criteria

- [ ] **A student can complete the core task without reading JSON or a tool name.** Unmet: the purchase path runs through the tool index with raw names (`tool-index-dialog.tsx:41-43`), the sensor picker needs a catalog id, and the value readout is an envelope dump (`manager.ts:318-335`).
- [ ] **Every expensive or irreversible action has a preview and a confirmation.** Unmet: confirmation exists (Review -> Do it), but information purchases have no preview (`registry.ts:235-247`; `action-dialog.tsx:516-521`) and no deal lines (`action-summary.ts:466-484`).
- [x] **The result is visible in the journal/inbox and can be inspected.** Met at the minimum bar: every call writes an inbox entry with details, NAV and links (`manager.ts:197-229`; `journal-panel.tsx:518-595`), though the text is an envelope dump and nested output is dropped.
- [ ] **The value estimate is visibly descriptive and cannot spend money.** Unmet: the read-only badge exists (`action-dialog.tsx:98-104`), but no value estimate is rendered, so its descriptive nature cannot be shown; the "advice only" string is unused (`language.ts:383`).
- [ ] **Every purchase has a receipt with its price and output.** Unmet: the receipt stage is generic (`action-dialog.tsx:1043-1133`); scouting carries no price (`info-economy.ts:780-784`), subscription output is nested away (`manager.ts:337-351`), and the trial estimate is dropped.
- [ ] **At least one purchase can be traced to a decision and a settled outcome.** Unmet: no tagging exists; the advice settlement check is forecast-level, not a decision (`info-desk.tsx:1936-1970`).
- [ ] **When no return can be computed, the ledger says so instead of inventing one.** Unmet for information: no information ledger exists; the Integrity advisory ledger says "settled delta not published" for advisory numbers generally (`integrity-desk.tsx:961-968`).
- [ ] **No purchase id, tool name or raw JSON appears in the shop, receipt or ledger; items read by name and output.** Unmet: the inbox badge is the raw tool name (`journal-panel.tsx:533`), the tool index prints raw names (`tool-index-dialog.tsx:41-43`), and the receipt prints raw detail keys and values (`outcome-banner.tsx:596-608`).
- [ ] **The value estimate is visually and semantically separate from the Buy control and cannot spend money.** Unmet: the value tool and the purchase tools are siblings in one Quick actions row (`info-desk.tsx:2179-2204`), and no estimate is shown.
- [ ] **The price is unit-labelled and the deal (price, cash after, expected output) is previewed before commitment; the receipt repeats the settled price.** Unmet: no deal preview for information actions; the same receipt mixes "$240.00" with "24000" (`settlement-preview.ts:120-127` vs `outcome-banner.tsx:596-608`).
- [ ] **The decision trail shows purchase -> decision -> settled delta, and each link opens its record.** Unmet: no trail exists; the decision trace shows calls only (`decision-trace-panel.tsx:115-169`).
- [ ] **At 360 px the shop and ledger have no horizontal overflow, targets are 44 px, and axe is clean with the dialog open.** Unmet: buttons are 24-32 px (`button.tsx:23-29`); overflow and axe are unverified static, and no shop or ledger exists to test.

## Core dependencies (out of scope)

- Prices, purchase tools, scouting output, trial estimates and settlement are engine-owned (`info-sensors.ts`, `info-economy.ts`, `info-value.ts`); the UI displays them and never invents a return.
- Whether a purchase changes a real decision is an engine-path question - the UI can only show the trail the player and the engine actually produced. The engine currently accepts both the free `scout_field` walk and the paid `scout_field_visit` for the same spray gate (`field-work-resistance.ts:97`).
- A purchase-to-decision link store and the ledger aggregation are server projections.
- Observe-domain dry-run support is a registry decision (`registry.ts:235-247`), not a frontend one.
- Whether sensor/subscription capital is amortised, and any paid-vs-unpaid A/B lens that would settle ROI, are engine and benchmark questions.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
