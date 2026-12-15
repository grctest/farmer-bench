# Culvert - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-02-culvert.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine registers culverts as a 120-day infrastructure asset with a condition-derived service factor for both field access and drainage, capped and de-duplicated storm/flood damage, a priced flood-protection action and one NAV authority, and the Water & Energy desk shows a culvert row and a blocked banner, but the crossing is mislabelled as a ditch in the watch list, has no lane chip, no flood-exposure chip, no protection action or receipt, and no AI watchlist.

## What the prompt asks for

- Make a hidden asset understandable: a water crossing with condition, a 120-day inspection clock and a clear service role.
- Show two consequences in one card: lane access and drainage.
- Make flood damage feel fair: capped, explained and preventable with a priced protection action.
- Let a student repair through a construct work order and see the water go down and the lane reopen.
- Keep the asset in NAV honestly: a failed culvert costs value once, and repair restores it.
- Guided Farm: a `Buildings & works` card with a `Drainage and crossings` group, a `Culvert C-1` row with `Inspect in N days`, condition and a `Lane` service chip, a pinned banner for a blocked lane or field, and `Protect assets` on storm warnings.
- Manual: an `Infrastructure` asset picker with inspect, repair, construct and protect actions plus a service-effects panel listing the lane and fields served.
- AI cockpit: an `Infrastructure watchlist` row per culvert with condition, due day, flood exposure, the model's calls and the resulting notices.
- A culvert card with id, condition ring, due day, overdue, status, `Serves: Lane north, Field 3`, last inspected and a flood-exposure chip.
- A storm warning card with event name, expected window, exposed assets, protection price and the damage cap, shown before the event.
- Receipts for flood damage with the cap, inspection, failure notice, repair complete and NAV delta; `Protected - damage reduced` with the covered ids.
- Warnings: `Storm coming`, `Overdue`, `Lane blocked`, `Condition low`.
- Failure recovery for overdue, lane blocked, not enough cash, no machine, duplicate flood damage and a pledged asset; a rejected action changes nothing.
- Accessibility: condition and status as words plus numbers plus colour, a game-day flood countdown, service chips with a list alternative, keyboard path, units, reduced motion, 360 px, axe-clean protection that names its price.

## Current UX support

Legend: yes = the surface does the job today; partial = something adjacent exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hidden asset with condition, 120-day clock, status | partial | partial | no | A culvert row shows a gauge and due day (`water-desk.tsx:1932-1973`); due day is 120 (`infrastructure-service.ts:51-52`); the projection has no overdue days, status word or last inspected (`observe-views.ts:2861-2874`) |
| Two consequences in one card: lane and drainage | partial | partial | no | The watch row maps a culvert to the `ditch` kind, so its chips read `Field access` and `Drainage` and never `Lane` (`observe-views.ts:2421-2437`, `:2449-2460`, `water-desk.tsx:2081-2091`) |
| Flood damage capped, explained, preventable | partial | partial | no | Damage is capped and per-event-stamped (`infrastructure-assets.ts:112-131`, `:1330-1435`); `protect_flood_assets` exists with a published price (`registry/infrastructure.ts:844-954`, `:157`) but no desk shows it |
| Protection priced before the event | no | partial | no | The tool prices sandbagging at $250 outside a flood window and $0 inside it (`registry/infrastructure.ts:894-950`); the card never offers it |
| Repair through a construct work order, lane reopens | partial | partial | no | Direct cash repair (`registry/infrastructure.ts:300-416`); construct only through the generic work order (`registry-work-orders.ts:414-436`); the banner clears when the asset is repaired |
| NAV once on failure, restored on repair | no | partial | no | NAV follows condition through one authority (`infrastructure-service.ts:346-359`); no receipt shows the NAV delta |
| Service-effects panel: lane and fields served | partial | partial | no | Generic affect chips only (`water-desk.tsx:2081-2091`); assets carry no `fieldId` in the projection (`observe-views.ts:2861-2874`) |
| Storm warning card with price and cap | no | no | no | Weather is a strip (`weather-strip.tsx`); no infrastructure exposure card exists |
| Receipts (flood, inspection, failure, repair, NAV) | partial | partial | no | The action receipt stage shows tool details (`action-dialog.tsx:883-981`); the desk keeps no receipt |
| Records > Infrastructure | partial | no | no | Generic record list (`office-dialog.tsx:803-862`); no crossing status or history |
| AI watchlist per culvert | no | no | no | `assetWatch` is in the observation (`observe-views.ts:2818`); the cockpit only streams logs (`AIScreen.tsx:792-803`) |

## Gaps

- The crossing is mislabelled: `ASSET_WATCH_KIND_BY_INFRASTRUCTURE_KIND` maps `culvert` to `ditch` (`observe-views.ts:2421-2437`), so the watch row renders a `Ditch` badge with a culvert id and ditch affects, and the player cannot tell a crossing from an open channel.
- No lane service is ever named. The prompt's `Lane` chip has no source: the affects table has a `lane` kind that yields `field_access` (`observe-views.ts:2456`), but a culvert never resolves to it.
- Flood exposure is invisible even though it is projected: assets publish `floodProtected`, `floodProtectedThroughDay` and `floodProtectedYearIndex` (`observe-views.ts:2861-2874`), and the desk reads none of them (`water-desk.tsx:1937-1956`).
- There is no storm warning card and no protection action on the card; `protect_flood_assets` is buried in the tool index, and its two prices ($250 sandbagging, free during a flood window) plus the damage cap are never shown before the event (`registry/infrastructure.ts:894-950`, `infrastructure-assets.ts:125-128`).
- No protection receipt: the tool returns protected machine, structure and infrastructure ids (`registry/infrastructure.ts:941-951`), but the desk shows nothing.
- No flood/storm damage receipt: exposure damage is applied at Night with one cap and a per-event stamp (`infrastructure-assets.ts:124-131`, `:1330-1435`), and the desk shows no condition lost or NAV change.
- The blocked banner treats a culvert like any asset: it says `Field access is blocked - culvert C-1 has failed` (`water-desk.tsx:1998-2004`) without naming the lane or the fields it drains, and without offering `Use another route`.
- The per-field drainage table (`water-desk.tsx:1770-1907`) reports tile, ponded depth and outlet state, but nothing ties a ponded field to a failed culvert.
- A healthy culvert has no inspect entry: the watch row's enabling tool is `get_infrastructure_status` until overdue (`observe-views.ts:2615-2622`).
- Repair is a cash button that jumps condition to 100 (`registry/infrastructure.ts:300-416`); the crewed construct path has no culvert-specific framing, and no `days of access restored` is shown.
- The empty state cannot be implemented as written: the Shop does not sell culverts, and registration is `register_infrastructure_asset` at a published cost (`registry/infrastructure.ts:137-258`).
- No status word, sparkline or `last inspected` is available from the projection (`observe-views.ts:2861-2874`), although the state stores them (`infrastructure-assets.ts:181-212`).

## Proposed UX

- **Crossings card** in the Water & Energy desk, above the generic drainage list: one row per culvert - `C-1 · serves Lane north · Field 3 · condition 71% (Fair) · due day 84 · in 22 days · flood exposure High`.
- **Row chips**: `Lane` and `Drainage` as separate text chips with icons, plus a `Protected through day N` chip when protection is active; a failed row leads with `Lane blocked`.
- **Inspect sheet**: risk band from condition and overdue days, `No cash cost`, and what a failure would mean (`lane blocked, drainage -45%, NAV write-down`).
- **Protect sheet** from the row and from a storm warning: exposed assets with their ids, the sandbag price (or `No charge during a flood watch`), the damage cap, and a confirm that lists exactly what is covered; the receipt returns `Protected - damage reduced` with the ids.
- **Storm receipt**: event name, condition lost per asset, the cap applied, and one NAV line; read-only after the fact.
- **Repair sheet**: construct work order first (machine, crew, days, cost, condition after), direct repair as a fallback, and `Lane and drainage restored`.
- **Blocked banner**: `Lane north is blocked - culvert C-1 has failed.` with `Repair culvert`, `Inspect` and `Use another route` when one exists.
- **Records > Infrastructure**: a crossings table with kind, id, condition, due day, status, flood protection and last action.
- **AI cockpit**: a watchlist row per crossing with condition, due, flood exposure, service state and the model's calls.

Primary flow: the player sees `C-1 · 120-day inspection due` and a `Lane` chip → opens the card and reads condition and the fields it drains → `Inspect` shows the risk → a storm warning appears with exposed ids and a price → `Protect` shows the price and cap → the storm passes and the receipt shows damage and cap → `Repair` starts a construct job → completion reopens the lane, improves the drainage chip and recovers the NAV line.

## Data and server needs

- Project the lane and field ids served by each crossing, plus `overdueDays`, `daysUntilDue`, `lastInspectedDay`, `repairCostCents` and the service factor (`observe-views.ts:2861-2874`; the state and status tool already hold them: `infrastructure-assets.ts:181-212`, `registry/infrastructure.ts:417-473`).
- Fix or rename the culvert watch kind so the UI can say `Culvert` and `Lane` (`observe-views.ts:2421-2437`).
- Publish a storm exposure slice: event id and window, exposed asset ids, protection price, damage cap and protected-through day, from `protectAssetsFromFlood` and the weather damage path (`infrastructure-assets.ts:1691-1760`, `:1330-1435`).
- Publish per-asset NAV and its delta on damage and repair (`infrastructure-service.ts:346-359`).
- Add a flood-protection receipt (covered ids, price, damage reduced) to the tool result and keep it on the desk.
- Add `language.ts` copy for `NO_FLOOD`, `UNKNOWN_ASSET` protection and `INSUFFICIENT_CASH`.
- Add a deadline entry for the 120-day inspection (`observe-views.ts:5131-5144`).

## Accessibility

- Condition and status appear as a number, a word and the gauge shape, never colour alone (`water-desk.tsx:1958-1970`).
- The flood warning uses a game-day countdown, not a real-time flash, and the storm card states the window in days.
- Service chips carry text and have a list alternative in the service panel.
- The keyboard path row → protect sheet → confirm returns focus to the row; Escape keeps a discard guard (`action-dialog.tsx:215-235`).
- Amounts keep separators and units; `culvert` has a one-sentence glossary entry (`glossary.ts:503-507`).
- Reduced motion keeps the card update readable; protection chips appear instantly.
- At 360 px the crossing card and storm warning stack with no horizontal scroll; `Protect`, `Inspect` and `Repair` keep 44 px targets.
- Axe must be clean on the card and the storm warning, and the protection button names its price (`Protect assets - $250`).

## Player mental model and learnability

- **Prerequisites:** water crosses under roads, and a lane carries machines.
- **Likely misconception:** the culvert is invisible, so it is unimportant. One card must show both lane access and drainage; the service chips are the visible face of a hidden asset.
- **First success:** inspect one culvert before its 120-day due day, then protect it before a storm.
- **Teaching order:** what a culvert does, condition and due day, inspect, lane and field effects, flood protection, repair.
- **Safe practice:** a first storm with a low-cost protection option makes the choice reversible.

## Usability risks

- **Skipping the inspection** - prevention: the due-day chip and the storm-window warning sit on the card; recovery: `Culvert overdue` explains the risk and offers `Inspect`.
- **Ignoring the flood warning** - prevention: the storm card lists exposed assets, the protection price and the damage cap before the event; recovery: unprotected damage is applied up to the cap and explained in a receipt.
- **A blocked lane with no route** - prevention: the failure banner names the lane and field; recovery: `Repair` or `Use another route` if one exists.
- **Duplicate storm damage** - prevention: the damage receipt is read-only once applied and stamped per event (`infrastructure-assets.ts:1392`); recovery: the journal shows the single NAV change.
- **A disabled `Protect` with no visible reason** - prevention: when cash is short the button says `Not enough cash ($X short)` instead of going silent; recovery: the card offers `Sell grain` or protecting only the highest-exposure asset.
- **A missing flood cap read as unlimited** - prevention: an absent cap shows `Not published` and the receipt never invents one; recovery: the journal shows the single NAV change with its source.

## Emotional experience and pacing

- **Before:** low awareness of an unseen asset.
- **During:** discovery and a satisfying protect-before-storm choice.
- **After:** relief that the lane stayed open.
- **Peak and ending:** the storm passing with reduced damage is the peak; the repair receipt and NAV recovery are the ending.

## Juice and feedback moments

- **Inspection** (level 2): the condition ring updates and the lane chip refreshes; reduced motion: instant; sound: none.
- **Storm protection** (level 1): protected asset chips lock in before the event; reduced motion: same; sound: none.
- **Storm receipt** (level 2): damage and cap appear in one card; reduced motion: static receipt; sound: none.
- **Lane reopens** (level 3): the blocked banner clears and the queued work starts; reduced motion: final state; sound: none.

## Open questions

- Does an invisible asset ever feel worth caring for without a failure first?
- Is flood protection priced so a student can rationally say yes?
- Should the culvert card lead with the lane or with the drainage effect?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [x] The result is visible in the journal/inbox and can be inspected - notices and ledger lines exist.
- [ ] A student can explain what a culvert does and why the 120-day inspection matters.
- [ ] The card shows both lane and drainage effects.
- [ ] Flood protection is a real, priced choice shown before the storm.
- [ ] Damage is capped and explained, and NAV moves once.
- [ ] Repair reopens the lane and restores service.
- [ ] A failed asset never silently blocks work.
- [ ] The storm card lists exposed assets, the protection price and the damage cap before the event.
- [ ] Inspection and repair show cost, days and condition after before confirm.
- [ ] A missing cap, price or condition reads `Not published`, never zero or unlimited.
- [ ] Protected and unprotected damage both produce one receipt with the cap applied.
- [ ] A test names the behaviour: protection recorded before a storm reduces damage and NAV moves once - protection is engine-tested (`tests/unit/asset-fixes-infrastructure.test.ts:120`), but no UI path exists.

## Core dependencies (out of scope)

- The service effects on lane access and drainage are engine-owned (`infrastructure-service.ts:124-152`, `:319-344`).
- An assets array with field and lane mapping in the observation is needed for the watchlist (`observe-views.ts:2861-2874`).
- Weather events must target infrastructure assets and respect the protection action (`infrastructure-assets.ts:1330-1435`, `:1691-1760`).
- The damage caps and NAV pricing must come from one engine authority (`infrastructure-assets.ts:121-131`, `infrastructure-service.ts:346-359`).
- Inspection risk and seeded outcomes are engine rules (`infrastructure-assets.ts:913-970`).
