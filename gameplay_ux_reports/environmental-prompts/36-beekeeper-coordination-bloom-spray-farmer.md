# Beekeeper coordination, bloom and spray - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/36-beekeeper-coordination-bloom-spray-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - spray legality, beekeeper notices, drift exposure and coordination fallout all exist in the engine and are reachable through Manual tool forms, but the Guided Farm has no spray board, notice composer, hive adjacency card, standing ledger or fallout receipt, so the player never sees the decision the feature is about.

## What the prompt asks for

- One place showing spray windows, pollinator restrictions, hive adjacency and beekeeper standing.
- Legality made clear: spraying a blooming crop beside hives is blocked or warned with a reason, never quietly allowed.
- Off-target drift visible as exposure at each hive.
- Colony strength and honey lost to spray exposure attributed to the spray event.
- Coordination made to matter: a timely notice visibly changes the outcome, a late one visibly does not.
- Standing and yield protected: fallout docks standing, and the bee-hazard yield factor reads from live colonies.
- A season recap that separates coordinated from careless sprays.
- Screens: spray board, notice composer with lead time, hive adjacency card, standing ledger, fallout receipt, spray dialog, empty state.
- Manual: `get_apiary_quality`, `get_bee_treatment_guard`, `nearestSensitiveNeighbour`, the spray form with `pollinatorAllowed`, and a `notifyPollinators` form.
- AI cockpit: the apiary job view with spray-window inputs, the notice call and its effect, the standing delta and rejected calls.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Spray board: window, bloom, hive distance, wind, legality | no | no | no | No component lists spray windows against hives; the Weather card shows only spray/harvest/outdoor status chips (`src/_astro/src/components/play/weather-card.tsx:137-150`) |
| Legality blocked or warned with a reason | no | partial | no | `pollinatorAllowed` refuses a bloom-restricted label while colonies forage (`src/farmbench/engine/application-constraints.ts:448-456,618-622`); default label mode prices the violation and still books the pass, `strict` hard-blocks (`src/farmbench/tools/registry/field-work.ts:369-377`) |
| Notify pollinators with lead time | no | partial | no | `manage_sprayer action=notify` records field, apiary and day (`src/farmbench/tools/registry/sprayer-hygiene.ts:139-160`); a notice is valid for 30 days (`src/farmbench/engine/sprayer-hygiene.ts:47,867-883`); no Guided button, no lead-time control |
| Hive adjacency: distance, drift exposure, buffer state | no | partial | no | `driftExposureForPlacement` falls from 1 at 0 km to a 0.2 floor at 5 km (`src/farmbench/engine/apiary-quality.ts:800-822`); the projection publishes `driftGeometry` per colony (`src/farmbench/engine/observe-views.ts:3724-3737`) but no UI reads it |
| Poisoning legible: strength and honey lost attributed to the spray | no | partial | no | Drift kills foragers and posts a notice (`src/farmbench/engine/bees.ts:1235-1255,1978-1995`); the fallout receipt is never rendered |
| Coordination changes the outcome | no | partial | no | `beekeeperFallout` docks 12 standing points and 25% of the fee when a bloom spray was uncoordinated (`apiary-quality.ts:1009-1027`); the settlement applies `feeDockShare` (`bees.ts:1723-1748`) |
| Standing ledger with causes | partial | partial | no | Neighbours records carry standing and complaints (`src/_astro/src/components/game/neighbours-desk.tsx:79-142,398-450`); no apiary-specific change list links a fallout to its event |
| Bee-hazard yield factor from live colonies | no | partial | no | `beeHazardYieldFactor` returns 0.88 when a bloom spray meets foraging colonies (`src/farmbench/engine/crop-quality.ts:2040-2046`); the harvest applies it (`crop-completion-harvest.ts:1096`) but no card explains it |
| Season recap: coordinated vs careless sprays | no | no | no | No recap surface aggregates spray or hive events (`src/_astro/src/game/season-recap.ts:146-150`) |
| Accessibility: standing as number + label, lead time in hours and words | no | no | no | Nothing renders notices or drift; no sound-free or colour-free warning exists for a spray window |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No apiary desk and no spray board.** The desk registry stops at Animals for livestock (`office-dialog.tsx:191-213`); apiary is not a desk, and no screen lists applications against hives.
- **The pollinator legality is a tool-level gate, not a player warning.** The refusal text lives in `application-constraints.ts:618-622`, and the only player-facing nod is the pest triage sentence "Spraying during bloom can harm pollinators; hives are on or near this farm" (`pest-triage-wizard.tsx:194-200`).
- **The notice is write-only.** `manage_sprayer notify` stores a record (`sprayer-hygiene.ts:775-807`) and `pollinatorNoticeActive` reads it, but the UI never shows a notice's field, age or remaining validity, so "protected" versus "late" cannot be judged.
- **No drift display.** `driftGeometry` is projected with placement, nearest target distance, factor and basis (`observe-views.ts:3724-3737`) into an untyped `desks.apiary` (`protocol.ts:936`).
- **No fallout receipt.** The beekeeper hit becomes neighbour complaints and a notice (`bees.ts:1929-1942,1978-1995`), and the contract settlement docks the fee (`bees.ts:1723-1748`), but neither is itemized for the player.
- **The bee-hazard yield loss is silent.** `beeHazardYieldFactor` (0.88) enters the harvest without a journal line naming the spray, the hives or the lost value (`crop-completion-harvest.ts:1084-1096`).
- **The AI cockpit files apiary work under `other`.** `domainOfTool` has `manage_livestock`, `manage_pasture` and `manage_poultry` prefixes but no `manage_bees` or `manage_sprayer` apiary mapping (`src/_astro/src/game/decision-trace.ts:24-93`), so the job view cannot group the calls.
- **No empty state or season comparison.**

## Proposed UX

- **Apiary desk > Spray tab.** A board of scheduled and recent applications: field, bloom stage, nearest hive distance, wind band, legality chip ("allowed", "warned - pollinator", "blocked - label") and the deciding reason in plain words.
- **Notice composer.** Field, hive site, recipients, a lead-time control showing "effective before 14:00 tomorrow" or "too late - needs 24 h", and a one-sentence summary. The notice's validity window is drawn as a small bar, not hidden in a tool.
- **Hive adjacency card.** Hives sorted by distance with drift exposure as a labelled estimate, the wind band it assumes, and the buffer certification state. Selecting a hive highlights it on the farm map.
- **Standing ledger.** Standing as a number, a band word and a trend; the last five changes each with its event, day and a link to the fallout or notice.
- **Fallout receipt.** Colony, spray event, strength lost, honey lost, standing hit and the notice status at application time - one row per fact, no fanfare.
- **Spray dialog addition.** Before confirm: bloom stage, buffer distance, wind band, hive count within drift, and "notice protected / notice late / no notice" with the action to fix it.
- **Primary flow.** (1) The journal says a neighbour spray is scheduled near a hive. (2) The player opens the spray board and reads distance, wind and legality. (3) They notify or move the hive; the composer shows the lead time and whether it will land in time. (4) The application resolves and the hive card's exposure eases or the fallout receipt lands. (5) The standing ledger records the cause and the season recap compares it.
- **Empty state**: "No spray windows nearby. Hives are clear of scheduled applications."

## Data and server needs

- A typed apiary desk view with spray windows, notices, hive adjacency and standing history instead of `unknown` (`protocol.ts:936`).
- Publish notice records with field, apiary, day and expiry (the 30-day window in `sprayer-hygiene.ts:47`), plus whether a notice was active at application time.
- Expose `nearestSensitiveNeighbour` output (`community.ts:945-965`) and the per-hive `driftGeometry` already projected (`observe-views.ts:3724-3737`).
- Publish the fallout outcome (standing hit, fee dock share, notice status) as structured data on the turn result, not only as a notice string (`bees.ts:1723-1748,1978-1995`).
- Surface the pollination block from `get_field_status` (`observability.ts:796-830`) and the bee-hazard yield factor in the harvest preview (`crop-quality.ts:2040-2046`).
- Map `manage_bees`, `manage_sprayer` and `get_apiary_quality` into an apiary domain for the AI trace (`decision-trace.ts:24-93`).

## Accessibility

- Standing is a number with a band word and a trend arrow, never a colour.
- Lead time is shown in hours and as a sentence ("too late"), and the validity bar has a text range.
- Wind in km/h or m/s consistently, distances in m or km, money with currency and tabular figures.
- Notices are announced to screen readers with field, time and status; the fallout receipt is a labelled list.
- Reduced motion: the board does not flash and the fallout uses a static receipt.
- No sound-only warning for a spray window; the icon and text carry the meaning.

## Player mental model and learnability

- **Prerequisites:** bees forage on blooming crops, spray drift can reach hives, and neighbours share the landscape.
- **Likely misconception:** "A notice is just a courtesy; the spray is the sprayer's business." A timely notice changes exposure and the fee - the composer shows effective versus too late, and the receipt repeats it.
- **First success:** sending a timely notice and seeing the hive card's exposure estimate drop.
- **Teaching order:** spray window -> bloom plus adjacency -> legality -> notice lead time -> drift exposure -> fallout and standing.
- **Safe practice:** Practice mode; the first spray is a neighbour's with a notice already drafted.

## Usability risks

- **The "notified" badge is trusted after a late notice** - prevention: the badge reads "protected" only when the lead time was met, otherwise "late"; recovery: the receipt shows the timeline.
- **Moving hives looks free** - prevention: the move dialog shows move stress and days to recover; recovery: the hive card tracks recovery.
- **Standing loss is unexplained** - prevention: every change links to its fallout event; recovery: the ledger history.
- **Trust risk: drift exposure is shown as a precise number** - prevention: label it an estimate with the wind band; recovery: the receipt shows the actual damage.

## Emotional experience and pacing

- **Before:** neighbourly vigilance.
- **During:** urgency while the spray window narrows.
- **After:** relief when the notice lands; a heavy, attributable regret when it does not.
- **Peak and ending:** the peak is a spray that passes with no hive harm; the ending is the standing ledger at season close. Remove: vague guilt with no receipt.

## Juice and feedback moments

- **Notice delivered** (level 1): the notice chip flips to "protected" and the exposure estimate eases down; reduced motion: chip and value only; sound: none.
- **Spray window passes safely** (level 2): the board row closes with a soft check and the hive stays green; reduced motion: static check; sound: a distant sprayer fading, opt-in.
- **Fallout receipt** (level 2): each line settles in order - strength, honey, standing; reduced motion: final lines; sound: none - no fanfare for harm.

## Open questions

- How long should a notice remain effective - the rest of the day, the application, or the whole window?
- Should the player ever control the sprayer as well as the hives, or is this always a neighbour?
- How recoverable should standing be after a fallout?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The spray board shows bloom stage, hive distance, wind and legality for each window.
- [ ] Spraying a blooming field beside hives is blocked or warned with a reason.
- [ ] A timely notice visibly reduces exposure; a late notice visibly does not.
- [ ] Drift exposure appears on the hive card and in the fallout receipt.
- [ ] Standing changes are itemized and linked to their cause.
- [ ] The season recap distinguishes coordinated and careless sprays.

## Core dependencies (out of scope)

- Pollinator legality, off-target drift, spray exposure on colonies, fallout standing and the bee-hazard yield factor are engine-owned (`application-constraints.ts:448-456`, `apiary-quality.ts:800-1027`, `crop-quality.ts:2040-2046`).
- Whether a notice suppresses exposure, and for how long, is engine behaviour; the UI displays the published state and never promises protection the engine does not apply (`sprayer-hygiene.ts:47,867-883`).
- The low-drift buffer certification thresholds are catalog values.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No apiary desk and no spray board.** The desk registry stops at Animals for livestock (`office-dialog.tsx:191-213`); apiary is not a desk, and no screen lists applications against hives.
  - **The pollinator legality is a tool-level gate, not a player warning.** The refusal text lives in `application-constraints.ts:618-622`, and the only player-facing nod is the pest triage sentence "Spraying during bloom can harm pollinators; hives are on or near this farm" (`pest-triage-wizard.tsx:194-200`).
  - **The notice is write-only.** `manage_sprayer notify` stores a record (`sprayer-hygiene.ts:775-807`) and `pollinatorNoticeActive` reads it, but the UI never shows a notice's field, age or remaining validity, so "protected" versus "late" cannot be judged.
  - **No drift display.** `driftGeometry` is projected with placement, nearest target distance, factor and basis (`observe-views.ts:3724-3737`) into an untyped `desks.apiary` (`protocol.ts:936`).
  - **No fallout receipt.** The beekeeper hit becomes neighbour complaints and a notice (`bees.ts:1929-1942,1978-1995`), and the contract settlement docks the fee (`bees.ts:1723-1748`), but neither is itemized for the player.
  - **The bee-hazard yield loss is silent.** `beeHazardYieldFactor` (0.88) enters the harvest without a journal line naming the spray, the hives or the lost value (`crop-completion-harvest.ts:1084-1096`).
  - **The AI cockpit files apiary work under `other`.** `domainOfTool` has `manage_livestock`, `manage_pasture` and `manage_poultry` prefixes but no `manage_bees` or `manage_sprayer` apiary mapping (`src/_astro/src/game/decision-trace.ts:24-93`), so the job view cannot group the calls.
  - **No empty state or season comparison.**
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
