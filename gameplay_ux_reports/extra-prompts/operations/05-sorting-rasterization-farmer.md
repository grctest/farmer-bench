# Sorting and rasterization - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/05-sorting-rasterization-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and stronger on truthfulness than on control. The ranked queue, the "Why this order?" disclosure, the fairness-by-enterprise note and an exact-percentage coverage receipt — now embedded directly in the Work Orders desk — are real and honest; the receipt even separates the simplified picture from the exact engine value and names a failed invariant check. What is absent is the *experience* around them: the active order is not pinned, no row offers Pause, Resume or priority, there is no preemption banner, and the "field map" is a proportional strip-allocation bar rather than a worked-versus-unworked overlay. Grid resolution is deliberately engine-owned and read-only. So a student can ask "why is this job next?" and get a careful answer, but cannot act on the answer or audit the worked prefix on a map.

## What the prompt asks for

- An explainable order: any player can ask "why is this job next?" and read priority, then age, then id.
- A fair preemption: a paused job keeps its place, progress and reason, and the machine is visibly released.
- A truthful field map: the worked area equals the worked prefix, recomputed each advance, never appended twice.
- Bounded detail: when coverage is too large to draw, the map falls back with a plain note while the percentage stays exact.
- Stewardship: the player can tell a field that was worked from one only passed over.
- Priority at creation is a bounded whole number with its engine range, a default and a previewed resulting rank; pause uses a reason picker, not free text.
- A priority change or pause previews the rank move, the machine released and the progress kept before commitment.
- The active order is pinned at the top with its machine and crew; a preemption banner names the reason and "Resume when free".
- The map has a text alternative and uses texture and outline, not hue alone.
- The dispatch log records each pass's sorted order, preemptions and mask notes.
- Learning: the queue is taught as a rule, not a mood.

## Current UX support

Legend: **yes** = present and complete for this mode; **partial** = present but generic, incomplete or only on another surface; **no** = absent from the player-facing surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ranked queue rows | partial | partial | no | Numbered rows with priority chip, due day and wait ticks (`work-orders-desk.tsx:291-354`) |
| Explain an order's rank | yes | yes | no | "Why this order?" disclosure with priority, due day, id and comparator caveat (`work-orders-desk.tsx:328-349`) |
| Fairness / starvation explainer | partial | partial | no | Fairness note and longest-wait badge (`work-orders-desk.tsx:340-348`, `:356-380`); threshold falls back to "the published threshold" (`:363`) |
| Queue order matches a published rule | partial | partial | partial | Local sort by priority, due day, id (`work-orders-desk.tsx:72-90`); comparator explicitly not published (`:336-338`) |
| Pin the active order on top | no | no | no | `queueRows` filters to `status === 'queued'` (`work-orders-desk.tsx:80-82`) |
| Pause / resume / priority from the row | no | partial | no | Only a detached verb row (`work-orders-desk.tsx:478-492`); plan tray reorders staged calls (`plan-tray.tsx:68-95`) |
| Preemption banner with reason | no | no | no | `pausedReason` is a bare warning span (`work-orders-desk.tsx:137-139`); the rail shows TTL, not a preemption event (`:382-454`) |
| Exact coverage percentage | yes | yes | no | Engine value labelled "exact" (`coverage-receipt.tsx:285-293`) |
| Fallback / cap note | yes | yes | no | Map-state sentences name the run or cell cap and keep the percentage exact (`coverage-receipt.tsx:91-130`, `:305-309`) |
| Unavailable / failed-map state | yes | yes | no | "Map withheld" and "can't be drawn safely" states (`coverage-receipt.tsx:163-185`, `:221-234`) |
| Zone / strip distribution | yes | yes | no | Per-zone worked bars (`coverage-receipt.tsx:254-279`) and the Zone Board strip overlay (`field-desk.tsx:722-865`) |
| Worked-versus-unworked field map | no | no | no | `field-desk.tsx:868-955` is a proportional strip band, not a worked-prefix mask |
| Cell-resolution control | no | no | no | LOD ladder is read-only (`grid-telemetry.tsx:316-360`); "cell size is not a fallback cause" (`coverage-receipt.tsx:308`) |
| Coverage invariant honesty | yes | yes | no | `coverageInvariants` is published and surfaced (`protocol.ts:4667-4668`; `coverage-receipt.tsx:221-234`) |
| Dispatch log with sorted order and preemptions | no | no | partial | AI job list only links to a transcript (`job-list.tsx:136`); no sorted-order or preemption rows |

## Gaps

- `src/_astro/src/components/game/work-orders-desk.tsx:72-90` sorts queued rows by priority, then due day, then id, while the disclosure at `:332-339` admits the scheduler's internal comparator is not published. The list is an honest mirror, but it is not the engine's answer and cannot be labelled as the authoritative order.
- `src/_astro/src/components/game/work-orders-desk.tsx:80-82` excludes active orders entirely, so the player cannot see the job holding the machine, its crew, or a preemption that displaced another job.
- A pause is a dead end on the desk: `work-orders-desk.tsx:382-454` shows id, status, bumps, resume window and TTL but no Resume, Cancel, History or reason control. Those exist only as generic form verbs at `:478-492`.
- No preemption receipt exists. `work-orders-desk.tsx:137-139` prints `pausedReason` as a bare warning; nothing states "the harvest needed the combine; progress kept; machine released", and no "Resume when free" link appears.
- `src/_astro/src/components/game/field-desk.tsx:868-955` renders strip allocation as proportional band widths with a `role="img"` label of row ranges. It shows where zones sit, not which cells were worked, so the player cannot audit the worked prefix or distinguish worked from merely passed-over ground.
- `src/_astro/src/components/game/grid-telemetry.tsx:316-360` is a read-only telemetry board: LOD ladder 1 → 5 → 10 m, degraded fields and cell counts. There is no resolution control, and `coverage-receipt.tsx:308` correctly says cell size is not a fallback cause — so a control would be misleading without engine support.
- `src/_elysia/app/src/protocol.ts:4624-4673` publishes coverage runs, a bounded `coverageNote` (`mapState`, `reason`, `capValue`), invariant results, zone progress and committed zones, but no cell mask and no server-computed queue position. The detail drawer cannot show runs, cells and resolution side by side because the resolution is not in the note.
- `src/_astro/src/components/ai/job-list.tsx:136` offers only a transcript link; no dispatch log row carries the sorted order, preemptions or mask notes.

## Proposed UX

- **Queue board header (reuse the existing Work Orders desk):** "Line · 4 waiting · next dispatch: harvest field 3" plus a legend chip "rank = priority, then wait, then id". The active order is pinned in a separate "On the machine" row above the queue with its machine and crew chips. No new desk.
- **Ranked row:** `#3` in tabular text, operation in words, enterprise tag, priority chip, "waiting 6 ticks", due day and status. A single row menu holds "Why this order?", "Pause", "Change priority" and "Details". Every control is a 44 px target.
- **Why this order? popover:** keep the current honest caveat, add a small comparison of this order against the one directly ahead — priority, created day, wait ticks, id — with the winning reason highlighted. Rank reads "#3 · priority 5 · created day 12", never a bare internal id.
- **Pause flow:** reason picker from the published paused kinds (weather, operator, zone blocked), then a confirm block: "Machine combine 1 released · progress 62% kept · rank #3 held". The receipt stays in the dialog with "Resume when free" and "Done" — an in-dialog receipt, not a toast.
- **Preemption banner:** "Harvest paused - the combine went to a priority job. Progress kept, machine released." with "Resume when free". It names the reason from published data, never a guessed cause.
- **Field map:** a cell-free but honest zone map — one row per zone, worked share as a filled bar with a hatch for the unworked remainder, a zone outline and a focusable legend. The exact percentage sits beside it as the authoritative number, never bar-only.
- **Fallback state:** "Map simplified - over 512 coverage runs. Progress 62% is exact." with a Details disclosure listing runs, cells and the cap that fired. Crossing the cap must never change the number.
- **Unavailable state:** "The map isn't available for this order. Progress 62% is the engine's worked share and the order keeps working." Never an empty bar or 0%.
- **Manual inspector:** a compact table of queue position, priority, wait, due day, coverage runs and cap value, with a read-only "resolution is set by the engine at 5 m" instead of a fake resolution control.
- **AI cockpit:** a sober dispatch log with each pass's sorted order, preemptions and mask notes at level 0-1; no animation, no celebration.
- **Primary flow:** notice the rank → ask why → watch the active row → read the preemption banner → check the map legend → plan around the line.

## Data and server needs

- Reuse the published `WorkOrderView` fields (`protocol.ts:4624-4673`): `progressPct`, `pausedReason`, `createdTick`, `fairness`, `zoneProgress`, `committedZones`, `doneAcres`, `coverageRuns`, `coverageNote` and `coverageInvariants` already cover most of the receipt. Do not re-derive them.
- Add a server-computed `queuePosition` and `queueExplanation` from the scheduler's own comparator so the UI never re-sorts and the rank can be labelled authoritative.
- Add `preemptedByOrderId`, `machineId`, `machineReleased` and `rankHeld` to the paused projection so the banner and receipt can name the deal.
- Extend `coverageNote` with bounded `cellM`, `cells` and `runs` beside the existing `mapState`/`reason`/`capValue`, so the detail drawer can show runs, cells and resolution without exposing the raw mask.
- Expose a bounded per-zone worked share (or a non-cell mask projection) in `spatial.fields` so a worked-versus-unworked overlay can be drawn; the engine rasterizes the worked prefix, the UI only renders it.
- Keep the raw cell mask out of the player wire; send counts and bounded strips only, and preserve `redactSeeds`.

## Accessibility

- Rank is text (`#3`), not position alone; the active row carries an icon and the words "on the machine".
- The map legend, exact percentage and fallback note are reachable without the graphic; worked versus unworked uses hatch plus outline, not hue alone.
- The queue is a list with arrow-key navigation, Enter for details and Escape returning focus to the same row. Pause and priority dialogs trap focus, announce the receipt politely and return focus to the row.
- Reduced motion: rank reorder and preemption banner appear in place; the overlay jumps to the new state; no count-up that changes the settled percentage.
- Sound is opt-in: a soft brush for a zone filling and a short priority blip for preemption, never the only signal. Decision surfaces stay at level 1.
- At 360 px rank, enterprise and status share one line and age wraps below; the queue, map legend and detail note never scroll horizontally. Numbers use tabular figures with units ("6 ticks", "62%", "day 12"). Axe clean, no serious or critical violations.

## Player mental model and learnability

- **Prerequisites:** the student knows jobs compete for the same machines and crew hours.
- **Likely misconception:** "A lower rank means the game forgot me", or "the map looks coarser, so my progress is wrong". The why-popover explains the rule and a starvation threshold can dispatch ahead of priority; the legend separates the exact percentage from the simplified drawing.
- **First success:** asking why an order is next and getting an answer that matches the row's own chips.
- **Teaching order:** rank number → why this order → active-order pin → preemption banner → map legend → fallback note.
- **Safe practice:** Practice mode; pause and priority changes are reversible on the queue and the receipt says so.

## Usability risks

- **An order jumps the line with no explanation** - prevention: every rank has a why-popover and a stable published tie-break; recovery: the popover compares the two orders directly.
- **Preemption loses progress or the machine** - prevention: the pause preview states machine released, progress kept and rank held; recovery: resume keeps the same order and percentage.
- **The map doubles a cell or appends instead of recomputing** - prevention: the overlay is redrawn from total progress each advance, never appended; recovery: "Report this map" keeps the pass number.
- **Trust risk - the fallback looks resolution-driven** - prevention: the note names the run or cell cap that fired and says cell size is not a fallback cause; recovery: the detail drawer shows runs, cells and cap side by side.
- **Disabled-option risk - a paused row has no visible reason** - prevention: the row carries the pause reason and resume window and Pause/Resume stay enabled with an explanation; recovery: "Resume when free" restores the row with the same rank and progress.
- **A missing percentage reads as zero** - prevention: unavailable coverage renders "not available", never 0% or an empty bar; recovery: the work log still states the completed acres.

## Emotional experience and pacing

- **Before:** curiosity — the line is busy and the day is moving.
- **During:** clarity while reading ranks and watching the map fill; no suspicion that the queue is arbitrary.
- **After:** fairness — even the paused job feels treated well, and the dispatch summary closes the loop.
- **Peak and ending:** the peak is a well-explained jump or a zone filling to its settled percentage; the ending is a quiet dispatch receipt. Remove the feeling of "the game is cheating my queue".

## Juice and feedback moments

- **Dispatch pass** (level 1): the active row advances one step and the machine chip reattaches; reduced motion: instant row update; sound: none.
- **Map fills a zone** (level 2, Guided Farm milestone): the worked share sweeps to the zone edge and the percentage ticks to its settled value; reduced motion: final fill and number; sound: a soft brush, opt-in. The count ends on the exact value and can be skipped.
- **Preemption** (level 2): the paused row keeps its rank badge while the machine chip visibly moves to the urgent job; reduced motion: chips swap in place; sound: a short priority blip, opt-in. Manual keeps this at level 1; the AI cockpit stays at 0-1 with a status line only.

## Open questions

- Should priority be editable after creation, or only at creation and through a deliberate reorder?
- What is the right map for a classroom — a zone-share bar, a strip row map, or a full cell mask with LOD?
- Should the why-popover compare two orders side by side, or explain one rank at a time?
- If the scheduler comparator is never published, should the queue be labelled "a mirror, not the authority" permanently rather than implied to be exact?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Queue order is deterministic and explainable: priority first, then age, then id, computed server-side.
- [ ] The active order is visible with its machine and crew, and a preemption shows a banner naming the reason, machine released and progress kept.
- [ ] A paused order can be resumed, cancelled or reprioritized from its row, and each ends in a receipt inside the dialog.
- [ ] The coverage percentage is exact and labelled; a simplified or unavailable map never changes it and never renders as 0%.
- [ ] A fallback note names the cap that fired, and the detail drawer shows runs, cells and the cap together.
- [ ] No raw order id, tool name or JSON appears on a player surface; the rank reads "#3 · priority 5 · created day 12".
- [ ] Priority is bounded, whole-numbered, defaulted, and the resulting rank is previewed beside the field.
- [ ] Every number is bounded, unit-labelled and defaulted where safe; estimates are labelled and missing is not zero.
- [ ] The queue, map legend and detail note are axe-clean (no serious/critical) with no horizontal overflow at 360 px.
- [ ] A regression test fails if crossing the cap changes the exact percentage or suppresses the cap note.

## Core dependencies (out of scope)

- The scheduler owns sort order, preemption and coverage caps; the UI must display its decisions and never re-sort locally.
- Rasterization, run/cell limits and cell addressing are engine authority; the map is a rendering of engine coverage, and a worked-prefix overlay needs a bounded projection the current view does not publish.
- The grid LOD ladder and mask resolution are engine properties, not a UI setting; a resolution control would be dishonest until the engine exposes one.
- Server-computed queue position, preemption attribution and a cell-resolution field in the coverage note are new engine/observation work; the UI cannot fabricate them.
