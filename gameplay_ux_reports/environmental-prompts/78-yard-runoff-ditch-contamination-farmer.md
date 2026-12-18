# Yard-runoff ditch contamination - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/78-yard-runoff-ditch-contamination-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported — this needs core work before any honest player surface can exist. The Manure desk is a storage/compost/application workbench with a generic `stockpile exposed to runoff` warning (`src/_astro/src/components/game/manure-desk.tsx:442-464,1148-1218`), but there is no Yard card, no containment or stack-move action in the catalog, no ditch detail, no routed-share value and no complaint notice naming a yard, rain and share (`src/_astro/src/components/game/journal-panel.tsx:907-969`). The server view has no yard fields (`src/_elysia/app/src/protocol.ts:2964-3003`), and decisively the engine's Night drainage pass receives no containment input at its only live caller, so `yardRunoffTowardDitch` defaults to false and no routing occurs. A UI that promised containment would change Night routing would be dishonest today.

## What the prompt asks for

- A Yard card with containment state, ditch distance, last rain and a routed share, with a simple sketch of where yard water will go.
- A conveyance share computed from rain and containment, shown as a readable percentage and labelled a model estimate with its inputs.
- A containment dialog with cost, crew hours and an estimated share-after range, not a promise.
- A Night post after rain showing the share, a notice and any complaint with its standing hit, all naming the yard.
- Yard, stack and ditch pickers with setback distance beside each destination, never a raw ditch id.
- A clear distinction between a yard-runoff setback and a manure-application setback, with each rule linked.
- A community standing tile showing what a wet year cost a contained versus an uncontained yard.
- A disabled Contain action that stays visible with crew-hour or cash gaps on its face.
- An honest `not yet routed — no rain recorded` state distinct from a settled 0%.
- Receipts with `Do another` keeping the yard selected, an empty state, 360 px stacking and axe clean.

## Current UX support

Legend: yes = a dedicated, labelled surface exists; partial = the value or verb exists but is generic, raw or unlabelled; no = absent from the mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Yard card: containment, ditch, last rain, share | no | no | no | `manure-desk.tsx:1148-1218` has storage/compost/application only; `ManureDeskView` has no yard fields (`protocol.ts:2964-3003`) |
| Route sketch yard → ditch → stream | no | no | no | No runoff drawing or caption exists anywhere in the frontend |
| Conveyance share estimate + inputs | no | no | no | No share field; engine `waterwayConveyanceShare` is unprojected (`src/farmbench/engine/tile-drainage.ts:362-366`, out of scope) |
| Containment dialog: cost, hours, share after | no | no | no | No contain action in `action-catalog.ts:254-262`; only the generic receipt stage (`action-dialog.tsx:1127-1130`) |
| Complaint notice with yard, rain, share, standing | partial | no | no | Generic NoticesTab (`journal-panel.tsx:907-969`), code text (`language.ts:1050-1051`), band-only StandingChip (`journal-panel.tsx:497-509`) |
| Yard-runoff vs application setback distinction | no | partial | no | Generic `Setback` fact (`manure-desk.tsx:61`) and breach warning (`664-668`); no rule label or link |
| Stack move picker with setback beside choices | no | no | no | Structure cards only (`manure-desk.tsx:448-455`); no stack/destination picker |
| Containment work-order queue | no | no | no | No containment work orders exist; generic work orders desk only |
| Disabled Contain with reason on face | no | no | no | No contain button; generic disabled uses a `title` (`manure-desk.tsx:1266-1267`) |
| Missing share vs settled 0 | no | no | no | No share value exists; `NotPublished` helper (`manure-desk.tsx:225`) is unused for this |
| Season containment-vs-complaints summary | no | no | no | Weather rows only (`season-recap.ts:398-452`); standings exist separately (`neighbours-desk.tsx:407-457`) |
| Empty state (`no complaints this season`) | partial | n/a | n/a | Generic `No notices yet` (`journal-panel.tsx:942-945`) |
| Community standing tile | partial | no | no | Standing strip (`neighbours-desk.tsx:365-376`) from `externalities['community']` (`observation.ts:3825-3827`); no complaint link |
| Yard/stack/ditch pickers, no raw id | no | no | no | No yard, stack or ditch records or pickers exist |
| Forecast rain as band | partial | no | no | Weather bands exist (`weather-strip.tsx:54-58`) but are not tied to a yard |

## Gaps

- **No yard surface.** `ManureDesk` (`manure-desk.tsx:1148`) shows the generic runoff warning (`442-464`) and a `not modelled` note (`382`) but no yard card, containment state, ditch proximity or routed share.
- **No verbs.** `action-catalog.ts` has no `contain`, `move stack` or `ditch detail` action; the only water-operations action is irrigation (`254-262`). No `Do another` receipt can exist.
- **No notice chain.** `NoticesTab` (`journal-panel.tsx:907-969`) renders generic code text; `YARD_RUNOFF_TO_DITCH` is not a complaint code (`src/farmbench/engine/community.ts:718-721`, out of scope), so no standing hit follows it.
- **Setbacks are undifferentiated.** `setbackChecks` (`manure-plan.ts:397-420`) and the desk warning (`manure-desk.tsx:61,664-668`) present a generic `Setback` fact with no yard-runoff-versus-manure-application rule distinction.
- **No projection.** `observation.ts` forwards raw notices (`6009`) but has no conveyance, routed-to-ditch, sediment or yard-runoff fields; the view contract (`protocol.ts:2964-3003`) omits them.
- **No season accounting.** `seasonWeatherRows` (`season-recap.ts:398-452`) has rain, regime and heat-dome rows but no containment spend or complaint comparison.
- **The engine cannot route from a player action today.** `DrainageContainmentInput` is optional (`src/farmbench/engine/automation.ts:317-321`), the only live caller `runNightAutomations` passes three arguments (`src/farmbench/engine/scheduler/index.ts:2309-2313`), and `advanceDrainageNight` then defaults `yardRunoffTowardDitch: false` and `contained: true` (`automation.ts:364-365`). No player containment can change Night routing.
- **Raw leaks.** Generic notice codes and band-only standing chips (`journal-panel.tsx:497-509,907-969`) bypass the humanising helpers (`tool-labels.ts:51-67`).

## Proposed UX

- **Honest Yard read-only card** on the Livestock desk, using only facts the engine publishes: a `Yard runoff risk` row with the generic runoff warning, an `unavailable` state for containment, ditch distance, last rain and routed share, and a plain sentence: `This build does not publish yard routing, so no share or complaint can be predicted here.` No drawn route sketch and no faux share bar until the engine publishes one.
- **Complaint notice**, when a genuine complaint is projected, in the inbox: the yard, the rain, the share at the time and the standing change, with a link to the enabling action (currently only the generic notice text exists at `journal-panel.tsx:907-969`).
- **Setback rows** that name which rule applies — `Yard-runoff setback` or `Manure-application setback` — each linking to its own rule, reusing the existing `KeyValueRows` pattern (`src/_astro/src/components/common/states.tsx:125-149`).
- **Community standing tile** on the Neighbours desk with a link from each complaint to the yard card, rather than a band-only chip (`neighbours-desk.tsx:365-376`).
- **Season recap** row for containment spend against complaints and standing, only from published settled values; otherwise `Not published` (`season-recap.ts:795-801`).
- **Disabled action path**: if a containment verb is exposed before the engine consumes it, keep it visible with `This action records a work order; Night routing in this build does not read yard containment` on its face. Do not imply a share drop that cannot happen.
- **Per-mode:** Guided Farm gets the honest card and notice; Manual keeps the schema forms with a read-only yard detail; the AI cockpit lists the Night drainage pass, any routing decision, the share and refusals as sober status rows — with an explicit note when routing is off.

## Data and server needs

- Project a typed yard view — containment state, ditch setback, last rain mm and days ago, routed share with an `estimate` flag and its inputs (rain, containment, yard area) — into `ManureDeskView` (`protocol.ts:2964-3003`); none exists today.
- Project `waterwayConveyanceShare`, `routedToDitch`, sediment loss and a contamination notice with an enabling action from the engine (`observe-views.ts:362-366,676-709`, out of scope) into the observation (`observation.ts:6009`).
- Make `YARD_RUNOFF_TO_DITCH` a real complaint code with a standing hit so the inbox and standing tile can tell a causal story (`community.ts:718-721`, out of scope).
- Publish yard-runoff setback and manure-application setback as separate named rules with links (`manure-plan.ts:397-420`).
- Publish containment spend and complaint counts for the recap (`season-recap.ts:398-452`) and a typed standing history (`neighbours-desk.tsx:407-457`).
- Engine work required before a containment action can change Night routing is listed under Core dependencies below; the UI must not design around it silently.
- Privacy: standing and neighbour complaints are community data; no operator keys or model prompts on the card.

## Accessibility

- Keyboard path: Livestock desk → yard card → complaint notice → standing tile, with focus returning to the card; any disabled verb carries its reason in text, not a `title` only (`manure-desk.tsx:1266-1267` is the current pattern to avoid).
- Containment state, share and standing are text plus icon plus colour; the route caption, where it exists, is written for every drawing; colour is never the only carrier.
- Units: metres for setback, mm for rain, `%` for share, standing as a number with a scale, all tabular.
- Reduced motion: any route sketch is static and the share snaps to its value; existing rules suppress `fb-rise`/`fb-stamp` (`src/_astro/src/styles/global.css:216-235`).
- Plain copy for conveyance, setback and standing via the glossary (`src/_astro/src/game/glossary.ts`).
- At 360 px the yard card, sketch and containment dialog reflow to one column with no horizontal scroll; contain and move chips are 44 px targets.
- Axe serious/critical clean on the Livestock desk with any dialog open; the visible label is the accessible name (`Contain the yard`, never an engine verb).

## Player mental model and learnability

- **Prerequisites:** rain runs downhill and animal waste can pollute water.
- **Likely misconception:** "Containment is a one-time build and then fine", or "the complaint is random." The correction needs the share driven by containment each rain and the complaint following the share; neither can be taught until the engine publishes them. Today the teachable fact is narrower: this build does not route yard runoff, so no share or complaint can be predicted.
- **First success:** reading an honest notice that explains why the share is unavailable, then seeing the standing tile update from a real complaint when one exists.
- **Teaching order:** yard → ditch → rain → share → containment → complaint → standing, deferred until the data exists.
- **Safe practice:** practice mode with a light rain and a tolerant neighbour, only once routing is real.

## Usability risks

- **A complaint looks random** — prevention: show rain, share and yard together when a complaint is published; recovery: the season view lines them up.
- **Setback rules are confused** — prevention: label yard-runoff versus manure-application setback and link each; recovery: the stack-move preview checks the right one.
- **Trust risk: the routed share reads as measured** — prevention: label it a model estimate with rain, containment and area inputs, and say `not yet routed` before the first rain; recovery: the ditch detail shows settled sediment.
- **Containment is assumed permanent** — prevention: show condition and maintenance on the contained state; recovery: a failed berm appears as a work order.
- **Contain disabled with no reason** — prevention: keep it visible with crew-hour or cash gap written on its face; recovery: the queue shows the waiting order and the crew it needs.
- **A missing share reads as 0%** — prevention: `not yet routed — no rain recorded` distinct from a settled 0%; recovery: the last rain event and its share stay on the card.
- **Trust risk: a promised share drop the engine cannot deliver** — prevention: the disabled verb states plainly that Night routing does not read containment in this build; recovery: the inbox repeats what the action actually recorded.

## Emotional experience and pacing

- **Before:** mild worry as the sky darkens over an unfinished yard.
- **During:** purposeful effort — deciding where to put the stack, ordering the berm — but with honest limits on what it changes.
- **After:** the quiet pride of a clean ditch after rain, or the social sting of a complaint, both earned.
- **Peak and ending:** a heavy rain with a contained yard and no complaint; the ending is the season standing tile. Remove shame spirals and random-feeling blame.

## Juice and feedback moments

- **Containment completes** (level 2): the yard sketch redraws with the berm and the path arrow disappears; reduced motion: static sketch; sound: a short gravel scrape, opt-in.
- **Heavy rain on an uncontained yard** (level 2): the route path thickens and the share number climbs; reduced motion: number only; sound: rain bed, opt-in.
- **Complaint posted** (level 2): a calm amber inbox card with yard, rain and standing change; reduced motion: static card; sound: one low note, opt-in.
- **Unavailable share** (level 1): a static `not yet routed` chip with no animation; reduced motion: unchanged; sound: none.

## Open questions

- Is the routed share best taught with the sketch, the number, or both once it exists?
- How should standing recover after a complaint — time, apology, or fixing the yard?
- When a yard is partially contained, what is the honest way to show remaining risk?
- How should the UI word a containment work order that the Night pass cannot consume today, without making the player feel cheated?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive action has a preview and a confirmation ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The UI states plainly that Night routing does not read yard containment in this build, rather than promising a share drop.
- [ ] The Yard card shows containment, ditch proximity and last rain where published; otherwise an `unavailable` state is shown.
- [ ] The routed share is labelled a model estimate with inputs once published, and forecast rain is shown as a band.
- [ ] A complaint, when it fires, names the yard, the rain and the share and links to the enabling action.
- [ ] The card distinguishes yard-runoff setbacks from manure-application setbacks.
- [ ] Containment and stack moves end in receipts with state after, cost posted, hours used and the share the next rain routes; `Do another` keeps the yard selected.
- [ ] The containment dialog shows cost, crew hours, share now against an estimated range after, and standing at risk before the order is placed.
- [ ] Yard, stack and ditch are readable pickers with the setback beside each destination; no raw ditch id is typed.
- [ ] An unavailable containment action stays visible with its reason (crew hours or cash), never a disabled button with an invisible cause.
- [ ] `not yet routed` and a settled 0% are distinct states.
- [ ] At 360 px the yard page has no overflow, targets are 44 px, and axe is serious/critical clean with any dialog open.

## Core dependencies (out of scope)

- Conveyance share, sediment loss and the contamination trigger are engine calibration; the UI displays them only if published.
- The Night drainage pass and whether yard containment is an input are engine behaviour. Today `runNightAutomations` passes no containment (`scheduler/index.ts:2309-2313`), so `advanceDrainageNight` defaults to no runoff (`automation.ts:364-365`) and `yardRunoffRouting` returns no route (`tile-drainage.ts:697-698`). Making containment an input is engine work; the UI must not silently promise it.
- Manure setbacks, complaint posting and community standing are engine authority; `YARD_RUNOFF_TO_DITCH` is not currently a complaint code (`community.ts:718-721`).
- Where a derived value is not published, the UI keeps an honest unavailable state instead of reconstructing it.
