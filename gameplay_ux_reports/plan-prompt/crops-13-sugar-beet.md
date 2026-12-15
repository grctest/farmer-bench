# Sugar beets - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-13-sugar-beet.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the long 1,550 GDD season, the beet defoliator-lifter scope, root storage with clamp conditions, the sugar/tare/value-factor bands and the next-season plow are all modelled, but the sugar and tare numbers are never shown to the player, the co-op delivery tool only accepts bushel lots while beets settle in tonnes, and the clamp's quality decline is invisible until it has already cost money.

## What the prompt asks for

- Teach the cooperative contract: one buyer, fixed terms, and a grade built from sugar versus tare.
- Make the long season and 1,550 GDD commitment legible, with a late harvest.
- Show the clamp as a living store: 10-30 days with frost protection, quality falling over time.
- Make the crop-scoped `beet_defoliator_lifter` a real requirement and the next-season plow a real obligation.
- Explain the 0.75-1.2 value factor and why a high value factor may not lift cash if the co-op price caps settlement.
- Guided Farm: an early-spring plan entry, a defoliation schedule card, a frost alert, a clamp dashboard and a co-op delivery screen.
- Manual: the guide, machine picker, clamp panel, Field drawer and plant/irrigate/weed/defoliate/lift/clamp/deliver actions.
- AI cockpit: a Sugar Beet job card with sugar/tare estimates, clamp life and delivery timing.
- A co-op contract volume bounded to expected tonnes, a scoped lifter picker with a hire option, and a clamp cover choice with cost.
- Accessibility: sugar and tare with units and plain-language explanation, a text-plus-bar clamp countdown, a one-sentence delivery announcement, and a keyboard-reachable "why this value factor" expander.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sugar-beet guide with co-op hero card, long-season strip, clamp profile and plow note | partial | partial | no | The guide card shows only name, category, maturity, seed rate and stand life (`crop-desk.tsx:1686-1740`); the root handling profile gets no card (only `produce`, `:284-297`); no varieties exist (`varieties.json`) |
| Sugar and tare visible and explained | no | no | no | The field read publishes sugar %, tare %, grade and value factor (`observability.ts:990-1010`) and the band note (`:2056-2075`); no frontend component reads them; the saleable lot carries no sugar/tare (`observe.ts:2211-2248`) and the storage lot protocol omits them (`protocol.ts:1475-1512`) |
| Co-op contract gate and bounded volume | partial | partial | no | Sugar beet has a co-op channel and is a contract-discounted crop (`markets.json`, `timing-curves.ts:1066-1111`); `deliver_to_coop` is a curated action (`action-catalog.ts:1180-1186`) but `join_coop` is not; the contract book shows signed contracts, not the beets gate (`contract-book.tsx:113-251`) |
| Co-op delivery of a beet lot | no | partial | no | `deliver_to_coop` requires `lot.unit === 'bu'` (`tools/registry/community.ts:535-545`); sugar beet yields tonnes (`catalog/data/crops/sugar_beet.json:59-66`); the refusal language exists (`language.ts:300-301`) |
| Clamp as a living store with frost protection | partial | partial | no | Root lots store via `store_root_crop` with clamp condition, hold days and frost protection (`tools/registry/storage.ts:2798`); `protect_clamp` costs $12 (`storage.ts:274`, `:290-300`); the storage desk shows clamp and held days (`storage-desk.tsx:373-548`); no sugar/tare trend or deliver-now advice |
| Value factor explained with its cap story | no | no | no | Bands and formula are engine-side (`crop-quality.ts:250-310`); the settlement uses the state factor with a 1.2 bound (`market-sale-paths.ts:700-708`); no UI shows the factor, and the quote bands are tool-only (`tools/registry/quotes.ts:397-415`) |
| Crop-scoped beet lifter enforced with a reason and hire | partial | partial | no | Scope is in the catalog (`equipment.json:891-909`) and enforced at harvest (`registry-work-order-harvest.ts:442-480`); the machine picker lists every machine unfiltered (`entity-options.ts:183`) |
| Frost risk at lift and in the clamp | partial | partial | no | Harvest publishes a frost gate and override (`registry-work-order-harvest.ts:508-565`); clamp multipliers are frozen 3x, wet 2.4x, warm 1.8x (`crop-quality.ts:264-272`); the UI shows a generic outcome and a clamp string only |
| Next-season plow obligation | partial | partial | no | Alert published (`observability.ts:860-870`), hard gate at planting (`registry-work-order-planting.ts:1414-1430`), 15% yield penalty if skipped (`crop-completion.ts:1001-1003`); no frontend card |
| Delivery ticket as estimate then settled check | partial | partial | no | The action preview and receipt show settlement lines (`action-dialog.tsx:983-1072`), but sugar/tare/value factor are not among the published lot fields, so they cannot appear on the ticket |
| AI job card with sugar/tare, clamp life and delivery timing | no | no | partial | The cockpit is a generic job launcher with a strategy brief and log/timeline (`AIScreen.tsx:455-500`, `:812-860`) |

Legend: yes = the surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists; every evidence cell names the component, module or tool.

## Gaps

- The central numbers never reach the player: sugar content, tare, grade and value factor are computed at harvest and in the field read (`crop-quality.ts:296-352`, `observability.ts:990-1010`) but are absent from the saleable-lot view (`observe.ts:2211-2248`) and the storage-lot protocol (`protocol.ts:1475-1512`).
- The co-op delivery path cannot accept a beet lot: `deliver_to_coop` rejects any unit other than `bu` (`tools/registry/community.ts:535-545`), while beets settle in tonnes (`catalog/data/crops/sugar_beet.json:59-66`). The player is told to use a channel that handles the unit (`language.ts:300-301`), but no beet co-op path exists.
- Co-op membership is hidden: `join_coop` is a tool (`tools/registry/finance.ts:2120`) with no curated action, while `deliver_to_coop` is curated (`action-catalog.ts:1180-1186`); a delivery without membership fails with an enabling tool the player cannot find in Guided Farm.
- The clamp's quality decline is invisible: sugar falls and tare rises with clamp days and condition (`crop-quality.ts:1580-1605`) and the multipliers are explicit (`:264-272`), but the lot passport shows only a clamp string (`storage-desk.tsx:263`, `:290`).
- Frost protection is a costed engine choice (`tools/registry/storage.ts:274`, `:290-300`) with no frost alert card and no projected damage.
- The value-factor story cannot be told: no surface shows the factor, its 0.75-1.2 band, or how it interacts with the quoted price (`market-sale-paths.ts:700-708`).
- The defoliation scheduler has no engine model to sit on: the beet harvest is a lifter operation (`equipment.json:891-909`) and sugar content depends on cumulative quality, delay, water and N (`crop-quality.ts:320-352`), not on a defoliation date.
- The guide never shows 1,550 GDD, the Sep 20-Nov 15 harvest window, the 10-30 day clamp profile or the $48/t co-op basis, though all are in the catalog (`catalog/data/crops/sugar_beet.json:4-66`).

## Proposed UX

- **Guide card.** "One buyer, one contract" header with the co-op basis ($/t), the 1,550 GDD long-season strip, the Sep 20-Nov 15 window, the clamp profile (`10-30 days, frost-protected, quality falls`) and the plow note. Sugar and tare are explained in one sentence each: "Sugar is what the co-op pays for; tare is dirt and tops it deducts."
- **Contract card.** The fixed terms, volume bounded to the field's expected tonnes, the delivery window, and a gate sentence: "Beets are sold through the co-op; a signed contract earns the full band, without one the lot takes the 0.8x fallback." A membership step sits beside it, not buried in the tool index.
- **Field card.** Stage timeline, sugar and tare estimates, frost risk and water/N stress. The sugar and tare estimates are labelled estimates until the co-op settlement.
- **Lift panel.** Expected tonnes, the scoped-lifter gate with incompatible machines grouped and explained, a hire option, root breakage and tare preview, and the frost override choice.
- **Clamp dashboard.** Days held / 10-30, temperature, cover on/off with cost, frost-protection status, projected sugar and tare at delivery, and a "deliver now" recommendation. Changing cover previews the new projection without resetting the clock.
- **Delivery screen.** Days in clamp, sugar and tare now, projected at the chosen slot, value factor with a "why this value factor" expander, the check marked an estimate until the co-op settles, then the settled number. Receipt with tonnes, sugar, tare, factor and "Deliver another lot".
- **Plow obligation card.** In the autumn plan, with a scheduled till and the 15% haircut named if skipped.

## Data and server needs

- Publish sugar content, tare, grade and value factor on `SaleableLotObservation` and `StorageLotView`; the engine already holds them on the lot (`crop-quality.ts:296-352`, `observe.ts:2211-2248`, `protocol.ts:1475-1512`).
- Provide a co-op delivery path for tonne/cwt root lots, or a beet-specific settlement route; `deliver_to_coop` is bushel-only (`tools/registry/community.ts:535-545`).
- Add a co-op membership step to the Guided Farm action set; `join_coop` exists in the tool registry (`tools/registry/finance.ts:2120`).
- Surface the clamp projection: sugar/tare decay and clamp condition are engine values (`crop-quality.ts:264-272`, `:1580-1605`) and should be projected per lot.
- Expose frost alert and clamp protection state to the clamp card (`tools/registry/storage.ts:274`).
- Project the value-factor band and its formula to the delivery screen (`tools/registry/quotes.ts:397-415`).
- The field array is `readonly unknown[]` (`protocol.ts:4214`), so sugar/tare field readouts have no typed contract.

## Accessibility

- Sugar, tare and value factor are announced as one sentence with units, and the "why this value factor" expander is keyboard reachable and returns focus when closed.
- The clamp countdown is text plus a bar, never colour alone.
- Machine gates explain themselves in words, and the lifter picker targets are 44 px.
- At 360 px the clamp dashboard and delivery ticket stack as labelled rows with no horizontal overflow.
- Charts have table alternatives and respect reduced motion.

## Player mental model and learnability

- **Prerequisites:** the student has completed a contract crop and a storage lesson, and can read a delivery ticket.
- **Likely misconception:** a high value factor means a high check, and beets store like grain. The delivery ticket must show the factor beside the quoted price, and the clamp card must show quality falling with days.
- **First success:** plant under the co-op contract, lift with the beet lifter, clamp with frost cover, and deliver a clean ticket with sugar and tare explained.
- **Teaching order:** one buyer and fixed terms, the long season, lifting and tare, clamp life and frost, the value factor and settlement, the next-season plow.
- **Safe practice:** the clamp dashboard projects sugar and tare before delivery, and the delivery preview can be compared across two dates without a penalty.

## Usability risks

- **Frost in the clamp** - prevention: frost cover is a visible, costed choice with a frost alert; recovery: the dashboard shows damage and offers a salvage delivery with the discounted ticket.
- **Assuming a high value factor lifts cash** - prevention: the expander shows the factor beside the quoted price; recovery: the settlement line explains the final check.
- **Booking the wrong lifter** - prevention: the picker groups incompatible machines with a reason; recovery: the order is refused with the correct machine and a hire option.
- **A missing sugar or tare sample treated as zero** - prevention: an unmeasured value reads "not published" and the ticket holds delivery; recovery: the screen says how to get the sample and what it costs.
- **Delivering without co-op membership** - prevention: the contract card includes the membership step; recovery: the failure names the step in plain words.
- **Frost damage discovered only when the clamp is opened** - prevention: the frost alert and cover choice are costed before storing; recovery: the salvage delivery shows the discounted ticket.

## Emotional experience and pacing

- **Before:** the seriousness of a co-op season - one buyer, one long commitment.
- **During:** patient summer work, then a compressed, frost-aware harvest and clamp watch.
- **After:** a clean delivery ticket, or a clear account of sugar lost in the clamp.
- **Peak and ending:** the first lift into the clamp is the peak; the delivery ticket with sugar, tare and value factor is the ending. Remove the sense that the co-op is an adversary.

## Juice and feedback moments

- **Lift into the clamp** (level 2): the beet pile rises and the clamp-cover status appears; reduced motion: the status and tonnes; sound: none.
- **Delivery ticket** (level 3): sugar %, tare % and value factor count up to the settled check; reduced motion: final numbers highlighted; sound: opt-in paper tear.
- **Clamp frost watch** (level 2): the cover status flips to protected and the temperature line steadies; reduced motion: static status; sound: none.

## Open questions

- Is one buyer understandable as a cooperative rather than as a monopoly?
- Does the value-factor cap feel fair when a student sees it for the first time?
- How many clamp days are enough to teach quality decline without making delivery a panic?

## Acceptance criteria

- [ ] A student understands before planting that sugar beets are sold through the co-operative.
- [ ] Sugar and tare are visible and explained before delivery.
- [ ] The clamp shows holding days, frost protection and quality decline.
- [ ] The value factor is explained on the delivery ticket.
- [ ] The crop-scoped lifter is enforced with a clear reason and a hire option.
- [ ] The next-season plow is a real obligation.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, JSON or machine id appears on a player surface; the lifter reads by name with the crop requirement in words.
- [ ] Contract volume is bounded to expected tonnes, sugar/tare/value factor are unit-labelled, and the check is marked an estimate until settled.
- [ ] The delivery screen shows days in clamp and sugar/tare now and projected beside the choice, and delivery ends in a receipt.
- [ ] A missing sugar or tare sample reads "not published" and holds delivery with an explanation, never a zero.
- [ ] The clamp dashboard and delivery ticket are axe-clean, keyboard complete, and fit 360 px with 44 px targets.
- [ ] A test names the behaviour: a value factor above the quoted band renders the capped settlement, not an uncapped check.

## Core dependencies (out of scope)

- The sugar/tare quality model and clamp storability.
- Co-operative contract settlement, the value-factor cap and the delivery path for non-bushel lots.
- Crop-scoped machine enforcement.
- The mandatory next-season plow rule.
