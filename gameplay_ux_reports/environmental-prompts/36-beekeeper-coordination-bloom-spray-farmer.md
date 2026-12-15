# Beekeeper coordination at bloom spray - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/36-beekeeper-coordination-bloom-spray-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - hive drift exposure, nearest sensitive target distance and the siting basis already reach the Apiary desk's Siting tab, pollinator notices appear on the sprayer hygiene card, and the crop record shows a bee-hazard chip at bloom, but there is no spray board, no notice composer with lead time and effective/too-late wording, no standing ledger, no fallout receipt and no season recap of coordinated versus careless sprays.

## What the prompt asks for

- Spray windows, pollinator restrictions, hive adjacency and standing in one place.
- Legality made clear: spraying a blooming crop beside hives blocked or warned with a reason, never quietly allowed.
- Drift from a neighbouring spray visible as exposure at each hive.
- Colony strength and honey lost to spray exposure attributed to the spray event.
- Coordination that matters: a timely notice visibly changes the outcome and a late notice visibly does not.
- Standing protected, with its changes itemized and linked to their cause.
- A season recap distinguishing coordinated and careless sprays, plus honest unavailable states when neighbour distance is unknown.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Spray board: windows, bloom, hive distance, wind, legality | no | partial | no | no apiary spray board; spray form is `action-catalog.ts:230-240`; pollinator constraint `application-constraints.ts:447-460` |
| Hive adjacency and drift exposure | partial | partial | no | Siting tab `apiary-desk.tsx:734-821`; drift rows `766-805`; exposure fact `179-184` |
| Nearest sensitive neighbour distance | partial | partial | no | `observe-views.ts:4385-4400` drift geometry from persisted neighbour distance; `community.ts:945` |
| Notify composer with lead time, effective vs too late | no | partial | no | `manage_sprayer action=notify` `sprayer-hygiene.ts:150-172`; notice record `775-816` |
| Pollinator notices and validity | partial | partial | no | sprayer hygiene card `sprayer-hygiene-card.tsx:270-271`; `pollinatorNoticeActive` `sprayer-hygiene.ts:867-880` |
| Legality chip with pollinator reason | partial | partial | no | engine constraint `application-constraints.ts:447-460`, `618`, `1550`; UI only a generic warning `pest-triage-wizard.tsx:199-200` |
| Bee-hazard at bloom on the crop record | yes | yes | no | `crop-plan.ts:268-280` pollination chip with `bloomSprayHiveRisk` |
| Fallout receipt: strength, honey, standing | no | no | no | engine `bees.ts:1690-1730`; `beekeeperFallout` `apiary-quality.ts:997-1027` |
| Standing ledger | partial | partial | no | buyer standing band in hive facts `apiary-desk.tsx:168`; beekeeper standing is not shown |
| Season recap: coordinated vs careless sprays | no | no | no | no apiary section `season-recap.tsx:119-159` |

Legend: yes = shipped and reaching the player; partial = some data or verb exists but the loop is incomplete; no = nothing player-facing in the UI.

## Gaps

- There is no spray board on the Apiary desk; the only spray surface is the generic field-work form (`action-catalog.ts:230-240`), and the pollinator constraint is enforced in the engine (`application-constraints.ts:447-460`, `618`) without a read-only chip in the guided form.
- Hive adjacency is shown as a drift factor and a nearest-target distance on the Siting tab (`apiary-desk.tsx:766-805`), not as a spray-window board with bloom stage and wind band.
- The notify action exists (`sprayer-hygiene.ts:150-172`, `notifyPollinators` `775-816`) but has no composer that reads `effective before 14:00` or `too late`; the lead time is not compared against the application.
- Notices are listed on the sprayer hygiene card (`sprayer-hygiene-card.tsx:270-271`) and an expired one raises a suggestion (`suggestions.ts:340-350`), but there is no hive-card exposure that eases after a notice.
- No fallout receipt and no beekeeper standing ledger: `beekeeperFallout` returns a 12-point standing hit and a 0.25 fee dock (`apiary-quality.ts:997-1027`) applied inside `bees.ts:1690-1730`, but nothing surfaces it.
- The bee-hazard chip on the crop record (`crop-plan.ts:268-280`) names the hazard only after the fact on a record; it is not tied to a hive or a notice.
- Unknown neighbour distance is already `null` in the projection (`observe-views.ts:4385-4400`) but the UI renders it as `none in range` (`apiary-desk.tsx:783-789`), which conflates unknown with zero.
- No season recap of coordinated versus careless sprays.

## Proposed UX

- Add a **Spray board** tab or card on the Apiary desk: one row per scheduled application with field, bloom stage, distance to the nearest hive, wind forecast band and a legality chip (`allowed`, `blocked`, `warned`) carrying the pollinator reason in text.
- **Notice composer** from a row: field picker, recipient picker, lead-time control that reads `effective before 14:00` or `too late` in words as it changes, and a plain summary; send is disabled only with a visible reason (`no pollinator contact for this field`, `notice already sent 2 h ago`).
- **Hive adjacency card:** hives sorted by distance, drift exposure labelled an estimate with the wind band, buffer certification state, and `distance not published` instead of 0 m.
- **Standing ledger:** the standing value with a trend word, and the last five changes each linked to its event.
- **Fallout receipt:** colony, spray event, strength lost, honey lost, standing hit, and the notice status at application time; no fanfare, each line counted up to its settled value.
- **Spray dialog** gains wind band, buffer distance, bloom stage and the pollinator warning before confirm, with the notice state shown.
- **Hive card:** exposure eases after a timely notice and stays put after a late one, with the notice chip reading `protected` only when the lead time was met, otherwise `late`.
- Empty state: "No spray windows nearby. Hives are clear of scheduled applications."
- **Season recap Spray block:** coordinated applications, late notices and fallout, with their standing deltas.

## Data and server needs

- Publish scheduled spray applications with field, bloom stage, nearest-hive distance and wind band so the board can rank them.
- Publish the pollinator legality result with its reason code from `application-constraints.ts:447-460`, not just a boolean.
- Publish notice records with sent time and an `effective` computation against the application time (`sprayer-hygiene.ts:775-816`, `867-880`); the validity window is engine-owned.
- Publish per-hive drift exposure with its estimate basis and wind band (`bees.ts:1196-1230`).
- Publish the fallout event lines: colony, strength lost, honey lost, standing hit, notice status (`apiary-quality.ts:997-1027`).
- Publish the beekeeper standing score, band and recent changes with causes.
- Keep `null` neighbour distance distinguishable from zero through the protocol and the UI (`observe-views.ts:4385-4400`).
- Keep pollinator legality, drift, exposure, fallout and yield factors engine-owned; whether a notice suppresses exposure is engine behavior.

## Accessibility

- Standing is a number with a label and a trend, not a colour.
- Lead time is shown in hours and as a plain sentence ("too late").
- Wind in km/h, distances in m, money with currency, all tabular.
- Notices are announced to screen readers with field, time and status.
- Reduced motion: the board does not flash; fallout uses a static receipt.
- No sound-only warning for a spray window.
- At 360 px the spray board rows and notice composer stack with no horizontal overflow; Notify, Move and Spray are 44 px targets.
- Axe clean on the Apiary desk with the notice composer open; standing is announced as "standing 64, falling", matching its visible label and trend.

## Player mental model and learnability

- **Prerequisites:** bees forage on blooming crops, spray drift can reach hives, and neighbours share the landscape.
- **Likely misconception:** "A notice is just a courtesy; the spray is the sprayer's business." A timely notice changes exposure - the composer shows effective versus too late, and the receipt repeats it.
- **First success:** send a timely notice and see drift exposure drop on the hive card.
- **Teaching order:** spray window → bloom + adjacency → legality → notice lead time → drift exposure → fallout and standing.
- **Safe practice:** Practice mode; the first spray is a neighbour's, with a notice already drafted.

## Usability risks

- **The "notified" badge is trusted after a late notice** - prevention: the badge reads "protected" only when the lead time was met, otherwise "late"; recovery: the receipt shows the timeline.
- **Moving hives looks free** - prevention: the move dialog shows move stress and days to recover; recovery: the hive card tracks recovery.
- **Standing loss is unexplained** - prevention: every change links to its fallout event; recovery: the ledger history.
- **Trust risk: drift exposure is shown as a precise number** - prevention: label it an estimate with the wind band; recovery: the receipt shows the actual damage.
- **Notify is disabled with no reason** - prevention: "no pollinator contact for this field" or "notice already sent 2 h ago"; recovery: the board shows the neighbour contact and notice history.
- **An unknown neighbour distance shows as 0 m** - prevention: "distance not published" instead of a number; recovery: the board marks the field as unavailable rather than near.

## Emotional experience and pacing

- **Before:** neighbourly vigilance.
- **During:** urgency while the spray window narrows.
- **After:** relief when the notice lands; a heavy, attributable regret when it does not.
- **Peak and ending:** the peak is a spray that passes with no hive harm; the ending is the standing ledger at season close. Remove vague guilt with no receipt.

## Juice and feedback moments

- **Notice delivered** (level 1): the notice chip flips to "protected" and the hive card's exposure eases down; reduced motion: chip and value only; sound: none.
- **Spray window passes safely** (level 2): the board row closes with a soft check and the hives stay clear; reduced motion: static check; sound: a distant sprayer fading, opt-in.
- **Fallout receipt** (level 2): the receipt lands with each line counting up - strength, honey, standing; reduced motion: final lines; sound: none - no fanfare for harm.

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
- [ ] Field, recipient, lead time, hive, site and spray window are pickers; no hive, field or neighbour id is typed.
- [ ] The notice composer states "effective" or "too late" before sending, and the receipt keeps the sent time and outcome.
- [ ] Drift exposure is labelled an estimate with the wind band, and the fallout receipt shows the settled colony, honey and standing losses.
- [ ] An unknown neighbour distance says "not published", never 0 m.
- [ ] The Apiary desk at 360 px has no horizontal overflow; axe is serious/critical clean with the notice composer open.

## Core dependencies (out of scope)

- Pollinator legality, off-target drift, spray exposure on colonies, fallout standing and the bee-hazard yield factor are engine-owned.
- Whether a notice suppresses exposure, and for how long, is engine behavior; the UI displays the published state and never promises protection the engine does not apply.
- The low-drift buffer certification thresholds are catalog values.
