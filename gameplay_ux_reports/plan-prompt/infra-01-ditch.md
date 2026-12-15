# Ditch - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-01-ditch.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine owns a real 90-day inspection clock, condition-derived drainage and field-access service, seeded Night failure, capped storm damage, persisted runoff stamps and NAV pricing, and the Water & Energy desk shows ditch condition, due day and a blocked-field banner, but the card has no inspect or repair verb, no overdue or last-inspected detail, no per-field service percentage, no storm receipt and no AI watchlist.

## What the prompt asks for

- Make a decaying asset visible: condition, inspection due day, overdue days and failed state, always as plain numbers.
- Teach the 90-day rhythm: inspect before it is due, because an uninspected overdue ditch is where failures come from.
- Connect condition to service: a failing ditch lowers drainage and can block field work, and repair restores both.
- Make repair real work: a construct job with crew, machine, time and money, not a magic button.
- Keep storm and flood damage bounded and explained, and let NAV move with condition.
- Reward planning: the cost of maintenance against the loss it prevents.
- Guided Farm: a `Buildings & works` card with a `Drainage` group, a ditch row with a condition meter and `Inspect in N days` or `Overdue`, a pinned banner for the blocked field, and reminders in Inbox and on the deadline wall.
- Manual: an `Infrastructure` tool group with an asset picker, `Inspect`, `Repair`, `Construct`, a read-only service-effects panel, and work orders in the work-order list.
- AI cockpit: an `Infrastructure watchlist` with condition, due day, failed state, service derate, the model's calls and the notices they produced.
- Screens: a ditch card with status word and sparkline, an inspection sheet with cost, crew and risk, a repair sheet with machine, crew, days, condition after and `What this prevents`, a blocked-field banner, a service-effects panel, receipts, Records > Infrastructure and an empty state.
- Before inspecting: cost, time, risk band and what failure means. After: the condition change and new due day. At night: a named failure notice, never silent.
- Storm receipt states condition lost, the cap and the NAV change. Repair posts cost once, restores condition, clears the banner and sets the next due day.
- Warnings: inspection overdue, condition below 40%, field work blocked, storm coming.
- Failure recovery for overdue, failed field block, insufficient cash, no machine, duplicate storm damage and a pledged asset; a rejected action changes nothing.
- Accessibility: condition as number, word and shape; due day as a day number plus words; service chips with a list alternative; keyboard path; units; reduced motion keeps values.

## Current UX support

Legend: yes = the surface does the job today; partial = something adjacent exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Condition, due day and failed state visible | partial | partial | no | Drainage rows show a condition gauge, a due day or a `failed` badge (`water-desk.tsx:1932-1973`); the projection carries only id, kind, condition, due day and failed (`observe-views.ts:2861-2874`); `get_infrastructure_status` adds overdue days and the next tool (`registry/infrastructure.ts:417-473`) |
| Overdue days and last inspected | no | partial | no | The engine computes overdue (`infrastructure-service.ts:103-115`) and stores `lastInspectedDay` (`infrastructure-assets.ts:190-191`); the desk projection omits both (`observe-views.ts:2861-2874`) |
| 90-day rhythm taught | partial | partial | no | Due day is shown; a Night notice fires once a year when due (`infrastructure-assets.ts:3271-3382`); no countdown in words and no rhythm explanation |
| Condition → service → field link | partial | partial | no | Watch rows carry `Field access`/`Drainage` affect tags (`water-desk.tsx:2081-2091`); the status tool publishes the field gate (`registry/infrastructure.ts:455-468`); asset rows have no `fieldId`, so no `Serves: Field 4` |
| Inspect from the card | partial | partial | no | The watch row offers inspect only while overdue (`observe-views.ts:2609-2622`); otherwise inspect is a specialist action in `More tools` (`action-catalog.ts:2674-2707`) |
| Inspection risk preview | no | partial | no | The roll uses condition and overdue days (`infrastructure-assets.ts:926-938`); the form shows no risk band, cost or consequence |
| Repair as real work | partial | partial | no | Direct cash repair restores to 100 (`registry/infrastructure.ts:300-416`, `infrastructure-assets.ts:1006-1064`); a crewed construct job exists only through the generic `start_work_order` (`registry-work-orders.ts:414-436`) |
| Blocked-field banner names the asset | partial | partial | no | The banner names kind and id and offers Repair or another field (`water-desk.tsx:1987-2030`); it never names the blocked field and never says drainage is derated |
| Storm/flood receipt with cap and NAV | no | partial | no | Night damage is capped and de-duplicated per event (`infrastructure-assets.ts:112-131`, `:1330-1435`); the desk shows no per-asset damage or NAV line |
| Inbox reminder and deadline wall | partial | partial | no | One notice per asset per year with the tool (`infrastructure-assets.ts:3344-3380`); no deadline entry exists for the inspection day (`observe-views.ts:5131-5144`) |
| Records > Infrastructure table | partial | no | no | The generic record list (`office-dialog.tsx:803-862`); no status, overdue or last-action columns |
| AI cockpit watchlist | no | no | no | `assetWatch` is attached to the observation (`observe-views.ts:2818`) but the cockpit streams logs and a timeline only (`AIScreen.tsx:792-803`) |

## Gaps

- The drainage asset rows are read-only (`water-desk.tsx:1932-1973`): a gauge and a due day, with no `Inspect`, `Repair`, `Improve` or `View service` verb. The only verbs live on the separate watch list below.
- No overdue days, last-inspected date or status word (`healthy`, `due`, `overdue`, `failed`). The engine computes overdue days (`infrastructure-service.ts:103-115`) and the status tool publishes them (`registry/infrastructure.ts:430-438`), but the `assets` slice omits both (`observe-views.ts:2861-2874`).
- No field mapping: infrastructure asset rows carry no `fieldId` (`observe-views.ts:2861-2874`), while gates publish `servesFieldId` (`:2890-2894`), so a ditch card cannot say which field it drains or blocks.
- Service chips are generic affect tags (`Field access`, `Drainage`, `water-desk.tsx:2081-2091`); there is no per-field `drainage -X%` with a `Why?` note, even though the engine derates drainage by a published factor (`infrastructure-service.ts:124-152`, `:161-177`).
- A healthy ditch has no inspect entry point: the watch row's enabling tool is `get_infrastructure_status` until overdue (`observe-views.ts:2615-2622`), so early inspection means finding `inspect_infrastructure_asset` in the tool index.
- Inspection has no preview, cost, crew or risk band; the engine roll is condition plus overdue (`infrastructure-assets.ts:926-938`) and the inspection is free and crewless, so the prompt's inspection sheet is partly a core dependency.
- Repair is a magic button rather than a job: `repair_infrastructure_asset` posts the recorded repair cost and jumps condition to 100 (`registry/infrastructure.ts:300-416`), while a crewed construct job is reachable only through the generic work-order form (`registry-work-orders.ts:414-436`).
- The blocked banner for a failed ditch says only `Field access is blocked` (`water-desk.tsx:1998-2004`); it never says the field's drainage is derated, and `drainage` stays a separate tag the player must interpret.
- No storm damage receipt: damage settles at Night (`infrastructure-assets.ts:1330-1435`), and the desk shows no per-asset damage or NAV line.
- NAV has no per-asset line: infrastructure is priced inside scoring (`infrastructure-service.ts:346-359`), while the Money desk NAV buckets come from record fields carrying no asset value (`finance-plan.ts:441-477`).
- Persisted drainage runoff stamps (water depth, soil loss, adjacent-field spread, FIFO cap 60) exist in state (`infrastructure-assets.ts:228-244`, `:279`) but no surface reads them.
- No deadline or calendar entry for the inspection day: the yearly Inbox notice is the only signal (`infrastructure-assets.ts:3271-3382`), and the wall shows only named and scheduled deadlines (`observe-views.ts:5131-5144`).
- The prompt's empty state does not fit this codebase: the Shop does not sell ditches, and registration is the specialist `register_infrastructure_asset` at a published cost (`registry/infrastructure.ts:137-258`).
- `NO_REPAIR_NEEDED` and the overdue-risk sentence have no tailored copy; `INSPECTION_DEFECT` and `INFRASTRUCTURE_FAILED` do (`language.ts:197-215`).

## Proposed UX

- **Drainage card** in the Water & Energy desk, one row per ditch: `<icon> D-2 · Serves Field 4 · condition 62% (Fair) · due day 42 · in 12 days`, with a small shape meter and a status word. Rows sort by risk (failed, overdue, low condition, due soon).
- **Row verbs**: `Inspect`, `Repair` and `Improve` open a sheet with the deal visible first - cost, crew hours, days, condition after and `What this prevents` (drainage factor, field access, NAV write-down).
- **Inspection sheet**: risk band from condition and overdue days, a plain sentence (`An uninspected overdue ditch is more likely to fail at Night`), the cost (or `No cash cost`), and the new due day after.
- **Repair sheet**: prefer a construct work order (machine, crew, days, cost) with a direct-repair fallback when no crew is free; show `Days of access and drainage restored`.
- **Blocked banner**: `Field 4 work is blocked - ditch D-2 has failed.` with `Repair ditch`, `Inspect` and `Choose another field`.
- **Service panel**: per field, `drainage -38%` and `access blocked` badges, each with a `Why?` line naming the failed asset and its factor.
- **Receipts**: inspection result, Night failure, storm damage with cap and NAV delta, repair completion - each one card, kept in the desk until dismissed.
- **Records > Infrastructure**: kind, id, condition, due day, status, last action and a link to the asset's notices.
- **AI cockpit**: a watchlist row per asset with condition, due, failed, service derate and the model's inspect/repair calls plus the notices they produced.

Primary flow: the player sees `D-2 · inspect in 3 days` with a condition bar below full → opens the card and reads the service chips → `Inspect` shows risk and cost → the result posts a receipt with condition before → after and a new due day → if it fails, the field banner appears → `Repair` previews the work order → completion refills the ring, clears the banner and shows the cost against the avoided loss.

## Data and server needs

- Add `fieldId`, `overdueDays`, `daysUntilDue`, `lastInspectedDay`, `repairCostCents` and the per-field service factor to the infrastructure asset projection (`observe-views.ts:2861-2874`); the status tool already computes them (`registry/infrastructure.ts:417-473`, `infrastructure-service.ts:227-250`).
- Publish a per-asset NAV value and the delta on failure, repair and storm (`infrastructure-service.ts:346-359`), so the receipt can show one NAV line.
- Add a storm/flood damage receipt slice (event id, condition lost, cap applied, NAV change) from `applyStructureWeatherDamage` (`infrastructure-assets.ts:1319-1435`).
- Add the inspection risk band to the tool result or a dry-run so the sheet can preview it without re-deriving the seeded roll (`infrastructure-assets.ts:926-938`).
- Add a deadline entry for the inspection due day with `inspect_infrastructure_asset` as the enabling tool (`observe-views.ts:5131-5144`).
- Surface runoff stamps in a drainage detail slice (`infrastructure-assets.ts:228-244`).
- Add `language.ts` copy for `NO_REPAIR_NEEDED`, `INSUFFICIENT_CASH` repair, `UNKNOWN_ASSET` and the overdue-risk sentence.

## Accessibility

- Condition is a number plus a word plus the gauge shape, never colour alone (`water-desk.tsx:1958-1970`).
- Due day prints the absolute day and a countdown in words.
- Service chips carry text and have a list alternative in the service panel.
- The keyboard path card → sheet → Review → confirm returns focus to the ditch row; Escape keeps a discard guard (`action-dialog.tsx:215-235`).
- Money and condition use separators and units; `construct` is explained as "hire a crew and machine to do the work".
- Reduced motion removes the ring animation but keeps the value; the failure banner appears instantly.
- At 360 px the ditch card and service list stack in one column; `Inspect`, `Repair` and snooze keep 44 px targets.
- Axe must be clean on the ditch card and the blocked banner, with `Repair ditch D-2` as the accessible name.

## Player mental model and learnability

- **Prerequisites:** water must leave a field, and machines need access.
- **Likely misconception:** a ditch is static map decoration. It decays, has a 90-day inspection clock and can fail at Night; the card must show condition, due day and service chips.
- **First success:** inspect one ditch before its due day and see the condition and next due day update.
- **Teaching order:** condition and due day, inspect, service effects, failure and blocked field, repair with a work order.
- **Safe practice:** a starter ditch far from harvest lets the first overdue inspection be survivable.

## Usability risks

- **Letting the inspection go overdue** - prevention: due-day countdown, Inbox notice and deadline entry; recovery: `Inspection overdue` explains the higher risk and offers `Inspect now`.
- **Repairing without a machine or crew** - prevention: the repair sheet shows machine and crew before confirm; recovery: `No machine available` offers `Assign another machine` or `Queue the work order`.
- **Reading a field block as a crop problem** - prevention: the banner names `ditch D-2` and links to the card; recovery: the banner offers `Repair ditch`, `Inspect` and `Choose another field`.
- **Treating storm damage as random** - prevention: the receipt states condition lost, the cap (40% per event) and the NAV change; recovery: protection is offered before the next storm.
- **A missing condition or cost read as zero** - prevention: an absent value shows `Not published` with a `Why?` note; recovery: Records > Infrastructure shows the last settled value and the journal line.
- **Two failure banners for one ditch** - prevention: one banner per blocked field that replaces rather than appends; recovery: dismissing it keeps the field's blocked chip and the repair path.

## Emotional experience and pacing

- **Before:** stewardship and quiet awareness of the drainage.
- **During:** a satisfying inspection rhythm with a little risk.
- **After:** relief when a field reopens; responsibility when a failure was avoidable.
- **Peak and ending:** the repaired field banner clearing is the peak; the receipt with avoided loss is the ending.

## Juice and feedback moments

- **Inspection receipt** (level 2): the condition ring moves and the new due day prints; reduced motion: instant ring; sound: none.
- **Failure at Night** (level 2): the card turns red and the field banner appears with a single firm scale; reduced motion: static banner; sound: none.
- **Repair complete** (level 3): the condition ring refills and the blocked banner clears; reduced motion: final state; sound: gravel, opt-in.
- **Storm protection** (level 1): the protection price and covered ids show before the event; reduced motion: same; sound: none.

## Open questions

- Is 90 days long enough that students forget, and is the reminder the only thing saving them?
- Does a failed ditch read as fair when the inspection was overdue?
- Should the service effect be a percentage or a plain "field blocked" state?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation - a generic dry run exists, no condition-after preview.
- [x] The result is visible in the journal/inbox and can be inspected - notices and ledger lines exist.
- [ ] A student can explain the 90-day inspection rhythm and why overdue is risky.
- [ ] Condition, due day and failed state are visible without opening a report - partial: condition and due day are, overdue is not.
- [ ] A failed ditch blocks the named field with a reason and a repair path - the reason names the asset, not the field.
- [ ] Repairing restores condition and visibly reopens the field.
- [ ] Storm damage is capped, explained and reflected once in NAV.
- [ ] A rejected action never changes condition, cash or access.
- [ ] The inspection and repair sheets show cost, crew hours, days and condition after before confirm.
- [ ] The blocked-field banner names the ditch and the field and offers `Repair ditch`, `Inspect` and `Choose another field`.
- [ ] Condition reads as a number, a word and a shape; a missing value reads `Not published`, never zero.
- [ ] Storm protection is priced per asset with covered assets listed before the event.
- [ ] A test names the behaviour: an overdue uninspected ditch can fail at Night - the Night pass exists (`infrastructure-assets.ts:3229-3387`) and derate/repair are tested (`tests/unit/final-assets-infrastructure.test.ts:91-105`), but no test names the seeded night failure.

## Core dependencies (out of scope)

- A live service effect from ditch condition to drainage and field access is engine-owned (`infrastructure-service.ts:124-152`, `:212-225`); the UI cannot invent it.
- An asset list with field mapping in the observation is needed for the watchlist; status reads alone are not enough (`observe-views.ts:2861-2874`).
- Storm and flood damage must target infrastructure assets in the engine (`infrastructure-assets.ts:1330-1435`).
- NAV must price the asset from one authority, and the UI must read that value rather than guess (`infrastructure-service.ts:346-359`).
- Inspection risk and seeded outcomes are engine rules; the UI can only preview and explain them (`infrastructure-assets.ts:913-970`).
