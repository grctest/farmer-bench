# Plug-and-transplant nursery - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/102-transplant-nursery-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with unusually strong honesty about what the engine does not publish. The Nursery card already shows a bounded batch (id, crop, plug count, health, dated ready/expiry window, days to ready, night minimum with an 80% forecast band, an estimated establishment gauge, frost-gate copy and a "warm window" comparison), plus "Plant this batch…" and "Raise a batch…" verbs and named alerts (`src/_astro/src/components/game/nursery-card.tsx:23-350`). The field-side `Stand & replant` card shows emerged plants vs target, the engine's replant verdict and a "Replant this field" action that states its cost (`src/_astro/src/components/game/field-stand-card.tsx:435-621`). The wire types `desks.transplants` (`src/_elysia/app/src/protocol.ts:2784`) with a bounded projection (`src/_elysia/app/src/sessions/observation.ts:3061-3176`). What is missing is the *hand-off* story: no cell cap shown on the card, no visible sow/expiry dates in the action form, no work-order resource picker in the plant-out preview, no two-cycle economics comparison, and no explicit "batch consumed exactly once" receipt.

## What the prompt asks for

- Sow a tray with a unique id, a cell cap, a ready date and an expiry, all visible at a glance.
- Hand off a ready batch into a real planting work order binding machine and crew, never a silent switch to direct seed.
- Readiness and expiry alerts that name the next enabling action, not just a warning.
- Respect the weather window; a missed window fails without destroying the tray or field.
- Treat a thin stand's replant recommendation as a real, visible state.
- Compare two cycles — plug cost, labour, lost-batch risk vs established crop sale — with "not enough settled data" where the engine cannot support a number.
- A Nursery card on the map, a Bench screen with Tray/Ready/Windows/Season tabs, inbox alerts, field stand card with replant, weather strip and suggestion cards.
- Plant-out preview names batch id, field, work-order resources, establishment bonus and forecast band; confirm button names the deal; in-dialog receipt.
- Full keyboard path, no colour-only status, units (cells, days, $/tray, plants/acre), text/table alternatives, reduced motion, first-use glossary for plug/cell/establishment bonus/stand.
- 360 px single-column, 44 px targets, axe-clean, names matching visible labels.

## Current UX support

Legend: yes = reachable and complete; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Nursery card on Field and Crop desks | yes | n/a | no | `nursery-card.tsx:23-350`, mounted at `field-desk.tsx:1453` and `crop-desk.tsx:2056`; no farmstead tile in `farm-board.tsx:480-585` |
| Batch id, cell count, crop, health, ready/expiry dates | partial | partial | no | `nursery-card.tsx:119-175` shows batch id, plugs, health, ready-day → ready-through-day and window days left; no cap or sow date |
| Ready / window-closed / countdown status | yes | partial | no | `nursery-card.tsx:124-134` Ready, Window closed, "ready in N days"; `expired` computed `:91-94` |
| Expected establishment as a labelled estimate | yes | partial | no | `nursery-card.tsx:176-192` `MetricGauge` with `estimate`; `NotPublished` reason at `:177-180` when seeded factor absent |
| Night forecast band and warm-window comparison | yes | partial | no | `nursery-card.tsx:162-173` night min + p10–p90 band; `:216-250` "Warm window" with days of waiting and frost override note |
| Frost gate with failed-stand risk | yes | partial | no | `nursery-card.tsx:193-215` gate, override requirement, risk %, basis text |
| Plant out consumes one batch into a work order | partial | partial | no | `nursery-card.tsx:251-267` "Plant this batch…" opens `plant-transplants` with `batchId`; no resource picker or receipt in the card |
| Readiness/expiry alerts naming enabling action | yes | n/a | no | `nursery-card.tsx:273-295` alerts with `alert.enablingTool`; `suggestions.ts:103-459` has no nursery-specific card |
| Stand vs target and replant verdict | yes | partial | no | `field-stand-card.tsx:435-621`, gauge `:504-541`, verdict text `:537-539`, "Replant this field" `:597-613` |
| Establishment credit attributed in journal/stand | yes | partial | no | `nursery-card.tsx:30-59,322-345` stand reconciliation; `field-stand-card.tsx:543-570` establishment credit line with enabling tool |
| Season tab with two-cycle economics | no | n/a | no | No season tab on the card; `season-recap.ts:796-911` breaks out by enterprise, not plug cost/labour/lost batches vs sale net |
| Honest "not published" for absent values | yes | partial | no | `nursery-card.tsx:310-321` warm-window counterfactual, hardening-off progress and settled population; `:177-180,207-212` seeded-factor reasons |
| In-dialog receipt naming batch consumed | no | partial | n/a | Generic `action-dialog.tsx:115,492` receipt; no batch-specific seal or "Raise another tray" |
| Glossary for plug/cell/establishment bonus/stand | yes | no | no | `glossary.ts:80-86` (establishment), `:88-95` (hardening-off), `:96-102` (plug), `:29-36` (stand); "cell cap" not defined |
| Bench tabs (Tray/Ready/Windows/Season) | no | n/a | no | The card is a single list, not a tabbed Bench screen |

## Gaps

- `src/_astro/src/components/game/nursery-card.tsx:139-175` — the card shows plugs but not the cell cap or sow date, so the prompt's four at-a-glance facts (id, cap, ready date, expiry) are only three.
- `src/_astro/src/components/game/nursery-card.tsx:251-267` — "Plant this batch…" passes only `batchId` to `plant-transplants`; there is no field picker, machine/operator picker, establishment-bonus figure or weather band in a plant-out preview, and the confirm button does not name "Plant T-14 into F-003".
- `src/_astro/src/components/game/nursery-card.tsx:310-321` — warm-window counterfactual, hardening-off progress and settled population are all `NotPublished`; the two-cycle comparison the prompt asks for cannot be built from this slice.
- `src/_astro/src/components/game/nursery-card.tsx:91-94` — "expired" is derived locally from `daysToReady === 0 && windowDaysRemaining === 0`; a missed-window recovery action is not shown in the card, only a generic `Plant this batch` for ready lots.
- `src/_astro/src/game/suggestions.ts:103-459` — no readiness/expiry suggestion card; the `deadline` card `:436-446` is generic and cannot name the batch or the next enabling action.
- `src/_astro/src/components/game/action-dialog.tsx:115,492` — the receipt is generic; there is no in-dialog "batch consumed / work order queued for day N / establishment bonus / stand target" seal with "Raise another tray".
- `src/_astro/src/components/game/field-stand-card.tsx:597-613` — the replant action passes `field_id` to a `plant` verb, not a seed-or-batch picker, so the prompt's "replant recommendation is a real state" is only half represented (the state is visible, the source choice is not).
- `src/_elysia/app/src/protocol.ts:2784` and `src/_elysia/app/src/sessions/observation.ts:3061-3176` — the transplant projection carries batches, alerts and summary but not cell cap, sow date, work-order resource binding or two-cycle cost rows.
- `src/_astro/src/game/glossary.ts:80-102` — "plug" and "establishment" are defined, but "cell", "cell cap" and "establishment bonus" as a settled, capped figure are not.
- No farmstead Nursery tile exists (`farm-board.tsx:480-585`); the card is discovered through Field/Crop desks.

## Proposed UX

- **Nursery card header:** keep the batch count, ready count and "establishment is an estimate" line (`nursery-card.tsx:76-82`) and add a window timeline: next ready date and next expiry date as full dates.
- **Batch card:** add two facts — "cells 72 of 200" (cap shown) and "sown 12 Mar" — beside the existing plugs/health/window facts (`nursery-card.tsx:139-175`). Keep the estimated establishment gauge and the warm-window comparison exactly as they are; they are the strongest existing teaching.
- **Plant-out dialog (new, reusing `ChoreWizard`):** steps Batch → Field → Resources → Review. Batch is a picker over the tray list labelled "T-14 — carrots — ready day 148" (never a typed id); field is a plantable-field picker; Resources shows machine and operator with hours; Review shows the capped establishment bonus, the forecast band for the chosen night and a confirm button named "Plant T-14 into F-003". The generic `plant-transplants` action form opened by `action-dialog.tsx` can be the final commit step, but the preview must precede it.
- **Missed-window card:** when `frostRequiresOverride` or a closed window is detected, show a calm amber card with cause, "tray preserved — plant when the window reopens" and a discard action only for genuinely expired trays.
- **Stand & replant card:** keep the existing verdict and gauge (`field-stand-card.tsx:504-541`), add a source picker "replant with seed / with another batch" and state the second-pass cost on the button (`:609-611` already says it costs a second planting pass).
- **Season tab (new, within the card):** two cycles side by side with plug cost, labour, lost batches and sale net from published records; when the engine cannot support a comparison, show "not enough settled data" — never a zero or a made-up gauge. Keep the existing `NotPublished` rows at `:310-321`.
- **Receipt:** after planting, the in-dialog receipt states batch consumed, work order queued for day N, capped establishment bonus and stand target, with "Raise another tray" and a journal link.
- **Plan queue:** stage "raise → wait for ready → plant → replant if thin" in `PlanTray` (`plan-tray.tsx:15-125`) with wait reasons.
- **Empty state:** "No trays yet. Raise your first batch and the ready date will appear here."

## Data and server needs

- Extend `TransplantDeskView` (`protocol.ts:2784`, built at `observation.ts:3061-3176`) with `cellCap`, `sownDay`/`sownYearIndex`, `expiryDay`, `workOrderResources` and the capped `establishmentBonusPct` as a structured, settled value.
- Publish a two-cycle comparison row set only when the engine has settled both cycles; otherwise publish an explicit "not enough settled data" reason, not a zero.
- Keep the existing honesty notes (`nursery-card.tsx:310-321`) tied to real absence: warm-window counterfactual, hardening-off trend and settled population are engine-owned.
- Add a guided plant-out verb with field, batch, machine and operator pickers; labels through `toolLabel` (`tool-labels.ts:51-67`). No raw `batchId` typed by the player.
- Project a field bloom/weather strip into the weather desk so the plant-out dialog can show the same band the card shows.
- Apply `redactSeeds` (`observation.ts:269-278,5474`); batch ids, days, cells and percentages survive, seeds do not.
- No new desk is required — the Nursery card and the shared action dialog are the surfaces.

## Accessibility

- Keyboard path: Field desk → Nursery card → batch → "Plant this batch…" → plant-out dialog → Confirm; focus trapped and restored by `use-focus-trap.ts:7-58` and `action-dialog.tsx:312-313`.
- No colour-only status: Ready, Window closed, expiring each get icon and word; the existing `Badge` text (`nursery-card.tsx:124-134`) is a good base.
- Units everywhere with tabular figures: cells, trays, days, $/tray, plants/acre; the card already uses `tabular-nums` for plugs, window and temperature (`:139-175`).
- The weather band needs a text summary and a table toggle — the card already prints "band 3–12 °C (80%)" at `:170-172`, keep that alongside any graphic.
- Reduced motion removes tray-fill and field transitions; final numbers appear at once (`juice.ts:4-16`).
- 360 px: bench header, batch cards and plant-out dialog stack in one column; raise/plant/discard are ≥44 px targets.
- 8th-grade copy; define "cell", "cell cap" and "establishment bonus" on first use in `glossary.ts` (existing `plug` at `:96` and `establishment` at `:80` are the anchors).
- Axe-clean with the plant-out dialog open; names match visible content — "Plant this batch", not `plant_transplants`.

## Player mental model and learnability

- **Prerequisites:** a plug is a young plant; a tray has finite cells; a plant has a window; weather after planting affects the stand.
- **Likely misconception:** "an empty tray means the planter will use seed instead." The plant-out dialog must name the batch id and the work order so the hand-off is visible — the card currently opens the action with only `batchId` (`nursery-card.tsx:257-261`).
- **First success:** raise a tray and watch the Ready chip appear (`:124-126`), then see the establishment estimate (`:182-191`).
- **Teaching order:** raise a tray → wait for ready → plant out → read the weather window → replant a thin stand → compare two cycles.
- **Safe practice:** practice mode with a forgiving field; an expired batch is preserved, not destroyed; planting previewed before Confirm (`action-dialog.tsx:194-198`).

## Usability risks

- **Planting looks like direct seed** - prevention: confirm dialog names batch id and work order; recovery: journal shows the batch consumed (the stand reconciliation at `nursery-card.tsx:322-345` is the existing ledger).
- **Batch expires unnoticed** - prevention: countdown on tray and an inbox alert with the plant-out action (`nursery-card.tsx:273-295`); recovery: expired batch stays visible with discard.
- **Weather damage blamed on the wrong cause** - prevention: journal names the weather event and affected field; recovery: field history shows each event and magnitude (today only `frostBasis` text at `:213-215`).
- **Trust risk — establishment bonus looks bigger than it is** - prevention: show the capped, settled value, never a marketing number; the existing gauge is labelled `estimate` (`:182-191`), so the receipt must mark the settled bonus separately; recovery: planting receipt repeats it.
- **Disabled Plant out with no visible reason** - prevention: "not ready — 3 days" or "expired — discard first" on the button face; recovery: card keeps the reason after the dialog closes.
- **Batch count invented when engine has none** - prevention: "not tracked" / "not published" where a gauge would be (`:177-180,310-321`); recovery: journal states which value was unavailable.
- **Missed window destroys the tray in the player's mind** - prevention: amber card explicitly says "tray preserved"; recovery: replant or wait actions remain visible.

## Emotional experience and pacing

- **Before:** tender responsibility for a bench of living starts.
- **During:** timing tension as readiness and the weather window converge — the warm-window comparison (`nursery-card.tsx:216-250`) is the existing pacing spine.
- **After:** satisfaction at an even stand; acceptance, not confusion, when a window is missed.
- **Peak and ending:** a field established from your own tray (juice 2–3 at this rare milestone); the two-cycle comparison is the ending (juice 0, evidence surface).
- **Feeling to remove:** blame ambiguity. Every lost batch or thin stand has a named cause and a named next action.

## Juice and feedback moments

- **Batch turns ready** (level 2): tray cells fill with green and the Ready chip pops once; reduced motion: chip only; sound: soft chime, opt-in (`juice.ts:18-33` caps Guided Farm at 2 by default).
- **Plant-out** (level 2): tray empties and field card settles on the new stand; reduced motion: final counts; sound: soil press, opt-in.
- **Frost window closes** (level 1): calm amber card with cause and next action; reduced motion: static card; sound: one low note, opt-in.
- **Two-cycle comparison** (level 3): two cycles settle side by side with the difference highlighted; reduced motion: final table; sound: none.
- Decision surfaces (Batch → Field → Resources → Review) stay at level 1.

## Open questions

- Should a tray hold one crop or a mix of varieties, and which teaches the batch model better?
- How much weather uncertainty should sit between "ready" and "planted" before the choice feels like a gamble? The current card shows an 80% band (`nursery-card.tsx:170-172`).
- Is the tray or the field card the better place to teach the establishment bonus — today it appears in both (`nursery-card.tsx:182-191`, `field-stand-card.tsx:543-570`).
- Should the two-cycle comparison be a Season tab on the card or part of the season recap, given the engine does not currently publish the needed cost rows?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every batch shows a unique id, cell cap, ready date and expiry.
- [ ] Plant-out consumes exactly one batch into a planting work order and never silently plants direct seed.
- [ ] Readiness and expiry alerts name the next enabling action.
- [ ] A missed window leaves the tray and field intact with a recovery action.
- [ ] Weather effects are attributed in the journal and no batch-health value is invented.
- [ ] The establishment bonus shown is the settled, capped value.
- [ ] The two-cycle comparison separates plug cost, labour and lost batches from sale net, or says "not enough settled data".
- [ ] No raw tool name, JSON or internal id on the Bench or plant-out dialog (`tool-labels.ts:66-67`).
- [ ] Every number is bounded and unit-labelled: cells 1..cap, planting date today, days to ready/expiry, $/tray, plants/acre.
- [ ] The deal is visible before commitment: batch, field, resources, capped bonus and forecast band.
- [ ] Planting ends in an in-dialog receipt; axe serious/critical clean; 360 px has no horizontal overflow.
- [ ] A test names the behaviour: a ready batch is consumed exactly once and an empty tray never falls back to direct seed.

## Core dependencies (out of scope)

- Batch caps, expiry, establishment bonus and weather factor are engine rules; the UI displays results (`nursery-card.tsx:176-192`).
- Work-order resource binding and scheduling are engine systems; the UI can only offer what the catalog publishes.
- Crop and plug prices are catalog truth.
- Batch health is not an engine field today; the card already says "not published" rather than showing a gauge (`nursery-card.tsx:314-317`) — keep that.
- The warm-window counterfactual requires a comparison run the engine does not produce (`nursery-card.tsx:310-313`); a two-cycle economics view must be built only from settled records the engine does publish.
