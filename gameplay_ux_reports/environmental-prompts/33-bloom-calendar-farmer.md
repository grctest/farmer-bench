# Bloom calendar farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/33-bloom-calendar-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Apiary desk's Bloom tab is a real, current bloom calendar: it renders engine `DateWindow`s for each bloom window, names the next window, lists field nectar rows with bloom-active and cut-blackout chips, and raises a `role="alert"` when a mown field has blacked out nectar (`src/_astro/src/components/game/apiary-desk.tsx:438-568`). It also labels window edges as estimates (`:499-502`). But the calendar is a read-only list: there is no placement map with bloom-radius rings and a bonus readout, no mowing confirmation dialog that warns before the cut, no harvest dialog tied to flow, no honey-flow chart, and no season recap of used/missed/mowed windows. The player can see the rhythm; they cannot choreograph against it.

## What the prompt asks for

- Bloom calendar strip with each source's start/end window, today marker and per-source labels; edges labeled estimate when month-granular.
- Bloom source list with crop/meadow name, stage, days remaining, nectar/day and hives in range.
- Hive placement map with bloom-radius rings, pins and a bonus readout that updates as the player drags.
- Placement and move pickers with the bloom bonus and travel stress previewed before commit.
- Mowing dialog showing bloom stage, "mowing now blacks out nectar until day X", affected hives, and defaulting to Cancel.
- Honey-flow chart of daily kg against bloom windows; harvest preview from flow-driven honey with grade and capacity.
- Journal alerts when windows open/close and a suggestion when a hive sits beside bloom.
- Season recap of used, missed and mowed-away windows.
- Accessible 360 px calendar/source list, keyboard-reachable window cells, 44 px targets, axe-clean.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card/form/list; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bloom calendar with windows + today | yes | partial | partial | `DateWindow` cards with currentDay marker (`src/_astro/src/components/game/apiary-desk.tsx:487-498`) |
| Next window + days until | yes | partial | no | "Next window opens day N" line (`apiary-desk.tsx:503-508`) |
| Window edges labeled estimate | yes | partial | no | "edges are estimates, not measured dates" (`apiary-desk.tsx:499-502`) |
| Empty state | yes | partial | no | "No bloom calendar is published yet." (`apiary-desk.tsx:481-484`) |
| Source list with stage/days/nectar/hives | partial | partial | no | Field nectar rows show crop, blooming chip, blackout and basis, no nectar/day or hives in range (`apiary-desk.tsx:513-547`) |
| Mown-forage blackout alert | yes | partial | no | `role="alert"` lists blacked-out fields and days left (`apiary-desk.tsx:455-477`) |
| Mowing confirmation dialog | no | partial | no | Blackout is reported after the fact; no confirm step (`apiary-desk.tsx:455-477`) |
| Hive placement map + bonus readout | no | no | no | Placement is a flat list of hive/placement/in-bloom (`apiary-desk.tsx:548-565`) |
| Move with travel stress preview | no | partial | no | Move appears only as a generic available verb (`apiary-desk.tsx:807-815`) |
| Honey-flow chart / harvest preview | no | partial | no | No apiary harvest dialog or chart (`src/_astro/src/game/action-catalog.ts:1097-1103`) |
| Journal window alerts / suggestion | partial | partial | partial | Generic alerts block; suggestions panel exists but no bloom-specific card (`src/_astro/src/components/game/animals-desk.tsx:1831-1851`) |
| Season recap of windows used/missed | no | no | no | Recap apiary block lists colonies/honey/withdrawals (`src/_astro/src/game/season-recap.ts:1001-1035`) |
| No raw ids as labels | no | partial | no | Field/hive ids printed in monospace (`apiary-desk.tsx:527`, `:554`) |

## Gaps

- **Calendar is read-only.** `DateWindow`s render start/end but are not keyboard-reachable cells that announce their window, and no drag placement exists (`apiary-desk.tsx:487-498`, `:548-565`).
- **Blackout is discovered after the mow.** The `role="alert"` lists affected fields only once `cutBlackoutUntilDay` is set (`apiary-desk.tsx:455-477`); there is no pre-commit warning, affected-hive list or Cancel default.
- **No bonus preview.** The placement list shows "in bloom / outside window" but no bonus number or window end date beside it (`apiary-desk.tsx:548-565`).
- **No source detail.** Nectar/day and hives-in-range are not projected into the source rows (`apiary-desk.tsx:521-544`).
- **No harvest connection.** Daily flow and harvest grade/capacity are absent from the desk (`apiary-desk.tsx:438-568`).
- **AI trace has no apiary domain.** Bee/field tools fall to `other` (`src/_astro/src/game/decision-trace.ts:5-103`).
- **No season recap.** The apiary enterprise row counts colonies only (`src/_astro/src/game/season-recap.ts:1001-1035`).
- **Raw ids in the surface.** Field and hive ids are printed verbatim (`apiary-desk.tsx:527`, `:554`).

## Proposed UX

- **Bloom calendar strip.** Keep the `DateWindow`s, add a year band with wildflower/crop windows, a today marker and per-source labels. Make each cell a keyboard-reachable button that announces its window; window edges carry the word "estimate" in text, not only a dashed style.
- **Bloom source list.** Add stage in plain words ("flowering", "past bloom"), days remaining, nectar per day and hives in range — with "not published" where the engine does not project it.
- **Hive placement map.** Bloom-radius rings, hive pins and a bonus readout that updates on drag, with a text equivalent (a picker of hive and destination by name/stage). The placement preview states the window end date beside the bonus, and says "outside every open window" before the move if no bloom is in range.
- **Mowing dialog.** Reuse the **action dialog**: field and machine pickers, bloom stage, "mowing now blacks out nectar until day X", affected hives listed, and Cancel as the default. Confirm restates the blackout length; the receipt repeats it and stays until dismissed.
- **Harvest preview.** Flow-driven honey estimate, grade and capacity, with the source and window end date.
- **Journal + suggestions.** "Bloom window opened" / "window closed" alerts and a suggestion card when a hive sits beside a blooming field; reuse **suggestions panel** and **inbox**.
- **Season chart and recap.** Daily kg with bloom windows shaded behind it; recap marks windows used, missed and mowed away.
- **Empty state.** "No bloom sources yet. Plant a nectar crop or find a wildflower meadow." — add the enabling action beside it.

## Data and server needs

- Typed apiary desk slice — currently `unknown` at the wire (`src/_elysia/app/src/protocol.ts:2742`) — with per-source window start/end, stage, days remaining, nectar/day and hives in range.
- Placement bonus estimate and window end date in the placement preview; travel stress and first-forage day for moves.
- Mow-preview fields: bloom stage, blackout end day, affected hives, with a server-side reason when unavailable.
- Daily honey-flow history by source for the chart and recap.
- Redaction: field/hive ids and neighbour site details stay behind the desk; show names and stages.

## Accessibility

- Calendar windows not color-only: label + pattern + stage name; dates as day numbers with month names where a calendar exists.
- Nectar figures in kg with tabular numerals; estimates marked in text.
- Reduced motion: calendar does not slide; today marker snaps.
- Keyboard: window cells reachable and announce their window; 360 px stack with no horizontal overflow; Mow/Place/Move ≥44 px.
- Axe-clean with the mowing dialog open; "estimate" carried by the word, not a dashed style.

## Player mental model and learnability

- **Prerequisites:** flowers give nectar only while blooming; bees forage within a radius of the hive.
- **Likely misconception:** "more flowers always means more honey, and mowing is just tidying." The mow dialog states the blackout in days and hives.
- **First success:** moving a hive beside a blooming field and seeing daily nectar rise.
- **Teaching order:** bloom stage → window dates → placement bonus → mowing blackout → harvest timing.
- **Safe practice:** Practice mode; mowing previewed, first mow during bloom recoverable by waiting with the loss shown.

## Usability risks

- **Mowing a blooming field by accident** - prevention: dialog shows stage/blackout and defaults to Cancel; recovery: journal names lost and next window.
- **Trust risk: calendar looks precise but is month-granular** - prevention: label edges estimates and show flat-month note; recovery: recap compares estimate and actual.
- **Bonus assumed permanent** - prevention: map shows window end date; recovery: move suggestion when it closes.
- **Overlapping windows split foragers invisibly** - prevention: source list shows hives in range of each window.
- **Hive outside every window has no action** - prevention: stalled-flow state shows next window and offers Move.
- **No feedback when placed outside bloom** - prevention: preview says "outside every open window" before the move.

## Emotional experience and pacing

- **Before:** curiosity about the farm's rhythm.
- **During:** focus while matching hives to windows.
- **After:** delight when flow spikes; clean regret when a mow costs a window.
- **Peak and ending:** first hive placed just before peak bloom; the season calendar with used windows. Remove confusion about why flow stopped.

## Juice and feedback moments

- **Window opens** (level 2): band fills, source row wakes; reduced motion: static fill; sound: soft chime, opt-in.
- **Hive placed beside bloom** (level 2): ring settles, bonus counts up; reduced motion: final bonus; sound: bee pass, opt-in.
- **Peak flow day** (level 3, milestone): flow bar rises, hive card glows once; reduced motion: bar only; sound: hum swell, opt-in.

## Open questions

- How much of the year calendar should a new player see before first winter?
- Is mowing during bloom a soft warning or a hard block with override?
- How to show overlapping windows without a color soup?

## Acceptance criteria

- [ ] A student can complete the core task without JSON or tool names.
- [ ] Every expensive/irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Calendar shows each source's window start/end and today.
- [ ] Placement beside an anthesis crop previews and applies a bonus.
- [ ] Mowing bloom warns with blackout and affected hives before confirm.
- [ ] Window dates from month-granular data labeled estimates.
- [ ] Mow dialog defaults to Cancel and receipt repeats consequences.
- [ ] 360 px, no overflow, keyboard-reachable cells, axe-clean with dialog open.

## Core dependencies (out of scope)

- Bloom calendar data, qualifying bloom crops and nectar-season fields are engine-owned.
- Bloom active state, placement bonus and daily honey-gain path belong to the apiary simulation.
- Stamping a nectar blackout when a blooming crop is mowed is engine work; the UI can only warn until it ships.
- Honey grade and settlement remain engine authority.
