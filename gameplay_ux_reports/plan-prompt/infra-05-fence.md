# Fence - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-05-fence.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the game carries two different fence models: a paddock fence that refuses herd moves with `FENCE_DOWN` and can be checked and repaired from the Animals desk, and a registered infrastructure fence asset that raises realized theft loss but is shown as a `Gate` row with no served pasture, no theft contribution and no fence card; nothing joins condition, the 140-day clock, containment and theft into one readable object.

## What the prompt asks for

- Make fence condition and the 140-day inspection rhythm visible, with a clear failed state.
- Connect a failed fence to real consequences: pasture assignment refused, animals exposed, theft loss up.
- Make repair a work order with crew, materials and time, and show containment restored.
- Let a student weigh fencing cost against the cost of a breakout or a theft.
- Keep NAV and storm damage consistent with the rest of the infrastructure system.
- Guided Farm: `Buildings & works` card, `Livestock and security` group, rows with condition and due day, a pinned banner (`Pasture 2 cannot be assigned - north fence failed`) and the inspection on the `Deadline wall`.
- Manual: `More tools` -> `Infrastructure`, inspect/repair/construct and a service panel listing pastures and animal groups.
- AI cockpit: a `Boundary watchlist` with condition, due day, exposure and the model's calls.
- Screens: fence card with id, condition bar, due day, overdue chip, `Serves: Pasture 2, Herd 4`, last inspected and a theft-exposure chip; pasture assignment sheet with a `Fix fence` link; repair sheet; breakout receipt; theft receipt with the deterrence breakdown; Records > Infrastructure; an empty state that teaches.
- Feedback: pastures and herds restored, cost, days and the risk of waiting before repair; a failure banner and Inbox notice; a storm receipt with the cap; one cost line; a theft line that names the fence factor; in-dialog receipts; the deal visible before commitment.
- Progression: unlock with the first livestock or boundary tutorial, with mastery badges for a season without breakouts and an on-time repair.
- Failure paths: assignment refused, animals out, insufficient cash, overdue inspection, pledged asset; a rejected assignment leaves the herd where it was.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fence condition and 140-day clock visible | partial | partial | partial | `infrastructure-service.ts:57-58` sets the 140-day due day; watch rows show condition and due day (`water-desk.tsx:2031-2084`; `water-plan.ts:1208-1250`); no fence-specific card or teaching |
| Fence identified as a fence | partial | partial | partial | the watch-kind table maps `fence: 'gate'` (`observe-views.ts:2428`), so the row badge reads `Gate` for a fence asset (`water-desk.tsx:2055`); only the raw id hints at the kind |
| Serves pastures and herds | no | no | no | asset carries `fieldId` only (`infrastructure-assets.ts:181-186`); the desk slice publishes no field/pasture link (`protocol.ts:2175-2187`) |
| Pasture assignment refused and names the fence | partial | partial | partial | the paddock gate refuses with `FENCE_DOWN` (`grazing.ts:485-520`; `housing.ts:691-694`) and the Animals desk shows fence down plus `Check fence` (`animals-desk.tsx:2356-2378`); this reads `paddock.fenceOk`, not the infrastructure fence asset |
| Animals exposed / theft loss up | partial | partial | partial | infrastructure fence feeds `theftUpliftForKind` at 0.35 (`farm-security.ts:76-93`) into `theftExposureFactor` (`farm-security.ts:96-106`) and the night theft payment (`transfers-night.ts:211`); no screen connects a failed fence asset to the loss |
| Theft contribution shown, not a bare number | no | partial | no | the security desk prints exposure, deterrence and `gate contributed`, but never `fenceUpliftPct` even though it is projected (`security-desk.tsx:597-604`, `733-741`; `observe-views.ts:2909-2915`) |
| Repair as a work order with crew, materials, time | partial | partial | partial | `repair_infrastructure_asset` repairs for cash (`registry/infrastructure.ts:303-414`); the paddock repair is a flat $15 (`housing.ts:74`; `registry/housing.ts:534-616`); the construct path needs a completed construct order (`infrastructure.ts:318-377`) that no Guided verb stages |
| Containment restored and visible | partial | partial | partial | paddock repair sets `fenceOk: true` and returns it (`registry/housing.ts:589-613`); the infrastructure repair has no containment readout |
| Breakout receipt | no | no | no | no receipt component; incidents and predation notices exist elsewhere but no breakout card ties cause, cost and recovery |
| Theft receipt with deterrence breakdown | partial | partial | no | the night path posts a ledger memo `Theft loss: <event id>` (`transfers-night.ts:221-250`); no receipt lists the factors, and `get_security_status` is the only breakdown (`registry/farm-security.ts:122-143`) |
| NAV and storm damage consistent | partial | partial | no | asset NAV is priced (`infrastructure-service.ts:353-359`) and storm damage is applied (`infrastructure-assets.ts:1392-1421`); no frontend line shows either for a fence |
| Empty state that teaches | no | no | no | the watch empty state is `Not published - this observation carries no asset watch list.` (`water-desk.tsx:2033`); no fence empty state |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- A fence asset is labelled `Gate` in the watch list because the shared watch kind is `gate` (`observe-views.ts:2428`); the badge (`water-desk.tsx:2055`) is the only identity the player gets, and it is wrong.
- The infrastructure fence and the paddock fence are disconnected: pasture refusal reads `paddock.fenceOk` (`grazing.ts:500-506`), while condition and theft read `state.extendedSystems.infrastructure.assets` (`farm-security.ts:86-106`); a player repairing one sees no change in the other.
- `fenceUpliftPct` is computed and sent (`observe-views.ts:2913`) but never rendered; the Gate access card shows only the gate's share (`security-desk.tsx:735-737`), so a failed fence silently raises theft exposure with no on-screen attribution.
- There is no fence card: no `Serves: Pasture 2, Herd 4`, no theft-exposure chip, no last-inspected day, no condition bar distinct from the generic watch row.
- The theft night posts a ledger line and memo (`transfers-night.ts:211-250`) but no receipt that credits the fence or any other deterrence factor; a student cannot tell why the loss was what it was.
- The breakout path has no receipt or recovery card; `FENCE_DOWN` is explained (`language.ts:205-206`) but the animals-out state and round-up path are not surfaced as one flow.
- The 140-day rhythm is never taught: no tutorial step, objective, hint or glossary entry covers a fence (`tutorial.ts:104-167`; `glossary.ts` has `deterrence` at 545 but no fence entry).
- The `Deadline wall` has no fence inspection; the only clock surface is the watch row's due-day text (`water-desk.tsx:2070-2078`).

## Proposed UX

- **`Livestock and security` group in the Water & infrastructure desk:** one row per fence with a condition ring, a status word (`Holding`, `Inspect in 9 days`, `Overdue 4 days`, `Down`), a `Serves Pasture 2 · Herd 4` chip, a theft chip (`Theft +12%`) and a chevron into the fence card.
- **Fence card (side sheet):** id, condition bar with number, due day and word countdown, last inspected, served pastures and herds, the theft-exposure chip with its factor, the paddock containment state, and `Why this matters` ("A failed fence raises theft loss and can refuse a pasture move.").
- **Pasture assignment sheet:** pasture, herd, capacity, paddock fence state (`ok` / `down`) and an infrastructure fence chip; a refusal names the fence (`Fix fence F-3`) and links to `fence_check` or the asset repair.
- **Repair sheet:** crew, materials, days, cost, condition before → after and `Restores: Pasture 2, Herd 4`; the paddock repair is a separate one-line `Mend paddock fence - $15`.
- **Theft receipt:** loss amount, cash cap, and a factor list (`fence ×1.18 · gate ×1.05 · patrol ×0.90 · no cameras`), with the fence's share highlighted.
- **Breakout receipt:** what got out, when, the fence condition at the time, the cost, and one recovery path (`Repair → Round up → Reassign → Check predation`).
- **Primary flow:** a herd move is refused → the sheet names the paddock fence and any failed asset → `Fix fence` shows the two repair options with cost and days → confirm → the paddock reads `Fence ok` and the move succeeds → the theft chip steps down.
- **Records > Infrastructure:** every boundary asset with its kind, condition, due day, served sites and last event.
- **Empty state:** "No fences yet. Fences keep animals in and predators and thieves out. Register one from the Infrastructure tools."

## Data and server needs

- Publish `fieldId`, `lastInspectedDay`, `lastInspectedYearIndex`, `overdueDays`, `daysUntilDue`, `repairCostCents`, `serviceFactor` and the paddock ids a fence serves on the asset slice (`protocol.ts:2175-2187`; `infrastructure-assets.ts:181-216`).
- Map a paddock's fence to the infrastructure fence id, or explicitly publish `paddockFence` and `boundaryFence` as different states so the UI cannot imply one repairs the other (`grazing.ts:485-520`; `farm-security.ts:86-106`).
- Render the already-projected `fenceUpliftPct` beside `gateUpliftPct` in the security gate card (`observe-views.ts:2909-2915`; `security-desk.tsx:597-604`).
- Expose the theft receipt's factor breakdown from the night payment (`transfers-night.ts:181-250`) into the journal or session view.
- Add catalog verbs `fence-inspect`, `fence-repair`, `fence-construct` and `paddock-fence-check` with asset and paddock prefills (`action-catalog.ts:2605`; `registry/housing.ts:1120-1137`).
- Surface `infrastructureAssetNavCents` for the fence so the card and the score agree (`infrastructure-service.ts:353-359`).
- Keep theft uplift, the 2x exposure cap and the 140-day risk in the engine (`farm-security.ts:96-106`; `infrastructure-service.ts:47-76`).

## Accessibility

- Condition is a number, a word and a ring, not colour; `Down` never relies on red alone.
- The refusal banner is keyboard reachable and announced, and its link names the fence (`Fix fence F-3`).
- Pasture and herd lists are real lists with text alternatives to chips.
- Amounts and days use units and separators (`140 days`, `$1,500`, `+12%`); the theft factor is labelled `exposure`, not certainty.
- Reduced motion keeps the condition and containment update; only the bar fill and chip step are removed (`juice.ts:14-22`).

## Player mental model and learnability

- **Prerequisites:** the student knows a pasture is assigned to a herd and that animals can break out or be stolen.
- **Likely misconception:** a fence that looks intact is secure. The card must show condition, the 140-day clock and last inspected together, and separate paddock containment from boundary theft exposure.
- **First success:** mend a paddock fence, watch `Fence down` become `Fence ok`, then assign the herd to the pasture.
- **Teaching order:** pasture refusal, fence condition and inspection clock, paddock repair, boundary theft exposure, then storm damage.
- **Safe practice:** a starter pasture whose fence can fail without losing animals teaches the repair loop before a real breakout.

## Usability risks

- **Repairing the wrong fence** - prevention: the card separates `Paddock fence` from `Boundary fence F-3` and names what each serves; recovery: the preview lists `Restores: Pasture 2, Herd 4` before confirmation.
- **Ignoring the overdue inspection until a pasture is refused** - prevention: the due-day chip and the Deadline wall carry the clock; recovery: the refusal links straight to both repair paths.
- **Trust risk: a theft loss with no attribution** - prevention: the theft receipt lists each deterrence factor and the cash cap; recovery: `get_security_status` reopens the breakdown.
- **Reading the theft-exposure chip as certainty** - prevention: it is labelled `exposure` with the expected loss in dollars; recovery: the receipt lists each factor.

## Emotional experience and pacing

- **Before:** quiet stewardship - the boundary is yours to ride and check.
- **During:** focused tension when a storm or overdue chip threatens the herd, with the repair cost in view.
- **After:** relief when containment is restored and the pasture assigns again; honesty, not blame, after a breakout.
- **Peak and ending:** the herd moving back in after repair is the peak; the theft or breakout receipt is the ending and must read as a lesson.

## Juice and feedback moments

- **Pasture assignment refused** (level 1): the banner pins with the fence id and a `Fix fence` link; reduced motion: same banner, no slide; sound: none.
- **Repair completes** (level 2): the condition bar refills and the theft chip steps down; reduced motion: instant bar and chip; sound: a soft hammer thunk, opt-in.
- **Theft receipt** (level 3, milestone): the loss settles once while each factor is credited; reduced motion: final breakdown at once; sound: none.

## Open questions

- Does a failed boundary fence stop every pasture assignment, or only the pastures it serves?
- Is theft exposure clearer as a percentage or as expected dollars lost per week?
- Should the breakout receipt lead with the cost or with the recovery steps?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain how a failed fence affects animals and theft risk.
- [ ] A pasture refusal names the fence and offers a fix.
- [ ] Repair visibly restores containment and improves exposure.
- [ ] The 140-day inspection clock and condition are visible.
- [ ] NAV reflects condition once and recovers on repair.
- [ ] A rejected action changes nothing.
- [ ] The theft chip is labelled exposure and the receipt lists every deterrence factor.
- [ ] A test names the behaviour: a failed fence refuses the assignment and a repair makes the same pasture assignable.

## Core dependencies (out of scope)

- Joining the paddock fence to the infrastructure fence asset is engine-owned (`grazing.ts:485-520`; `farm-security.ts:86-106`).
- Pasture-assignment refusal and theft uplift from fence condition must share one authority.
- Breakout and predation outcomes need engine state and a recovery path.
- Storm damage and NAV pricing come from one authority (`infrastructure-assets.ts:1392-1421`; `infrastructure-service.ts:353-359`).
- The 140-day clock and inspection risk are engine rules (`infrastructure-service.ts:47-76`).
