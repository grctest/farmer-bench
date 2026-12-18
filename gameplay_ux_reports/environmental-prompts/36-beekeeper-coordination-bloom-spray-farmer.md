# Beekeeper coordination bloom spray farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/36-beekeeper-coordination-bloom-spray-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current dashboard does have the raw pieces of coordination: the Sprayer care card publishes a label pre-flight with required buffer, distance to a sensitive site and plain "Block:" reasons, plus a Pollinator notices list with validity days, expiry state and a "Notify an apiary" button (`src/_astro/src/components/game/sprayer-hygiene-card.tsx:163-254`, `:298-347`). The Apiary Siting tab shows drift exposure factor and nearest target distance with an honest "Drift geometry is not published" fallback (`src/_astro/src/components/game/apiary-desk.tsx:767-806`), and the Neighbours desk reports standing bands (`src/_astro/src/components/game/neighbours-desk.tsx:85-99`). What is missing is the decision layer: no spray-window board with a legality chip and reason, no notice composer that states "effective" vs "too late" before sending, no fallout receipt, and no standing ledger itemized by cause.

## What the prompt asks for

- Spray window board: each application with field, bloom stage, distance to nearest hive, wind band and a legality chip (allowed/blocked/warned with reason).
- Notifying pollinators before application visibly changes exposure; a late notice visibly does not, with "effective before 14:00" / "too late" stated before sending.
- Drift exposure shown per hive as an estimate with wind uncertainty.
- Poisoning legible: colony strength and honey lost attributed to the spray event.
- Standing ledger with value, last five changes, causes and links; fallout docks standing.
- Receipts for notice (field, recipients, sent time, effective/late) and fallout (colony, strength, honey, standing, notice status).
- Spray dialog with wind band, buffer, bloom stage and pollinator warning before confirm.
- Honest unavailable state when a neighbour distance is not published — never 0 m.
- Accessible 360 px board/composer, 44 px targets, named standing, axe-clean.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card/form/list; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Spray window board with legality | partial | partial | no | Label pre-flight shows buffer/distance and "Block:" reasons, no board/legality chip (`src/_astro/src/components/game/sprayer-hygiene-card.tsx:163-254`) |
| Bloom stage on spray row | partial | partial | no | "Crop stage" in label pre-flight (`sprayer-hygiene-card.tsx:167-171`) |
| Wind band per window | no | partial | no | Weather strip has work-window verdicts but no wind-per-window band (`src/_astro/src/components/game/weather-strip.tsx:154-170`) |
| Pollinator notices + validity | yes | partial | partial | Notices list with days left/expired and noticeValidDays (`sprayer-hygiene-card.tsx:298-347`) |
| Notice composer with lead time | no | no | no | "Notify an apiary" is a one-shot generic action (`sprayer-hygiene-card.tsx:337-346`) |
| Effective vs too late before send | no | no | no | No lead-time control or wording (`sprayer-hygiene-card.tsx:298-347`) |
| Drift exposure on hive card | partial | partial | no | Siting tab shows `driftExposureFactor` and nearest target km (`src/_astro/src/components/game/apiary-desk.tsx:767-799`) |
| Exposure / poisoning attribution | no | partial | no | Smoke taint and buyer standing facts exist, no spray fallout line (`apiary-desk.tsx:171-196`) |
| Standing ledger with causes | partial | partial | no | Neighbours desk shows standing band/outlook, no itemized changes (`src/_astro/src/components/game/neighbours-desk.tsx:123-154`) |
| Fallout receipt | no | no | no | No fallout receipt stage (`src/_astro/src/components/game/action-dialog.tsx:172-219` is generic) |
| Unknown distance honesty | yes | partial | no | "distance Not published" and "Drift geometry is not published" (`sprayer-hygiene-card.tsx:188-191`; `apiary-desk.tsx:800-806`) |
| Journal alerts for scheduled spray | partial | partial | partial | Bloom-spray alerts filtered from alert feed (`sprayer-hygiene-card.tsx:64-75`) |
| 360 px / 44 px / axe | partial | partial | no | Named standing in neighbours desk; board/composer not yet built |

## Gaps

- **No spray-window board.** Legality appears only as post-hoc "Block:" reasons inside label pre-flight (`sprayer-hygiene-card.tsx:248-252`), not as a per-application chip with bloom stage, distance and wind.
- **Notify is one-shot.** The button stages `manage_sprayer {action:'notify'}` with no recipient, lead-time or effective/late preview (`sprayer-hygiene-card.tsx:337-346`).
- **No effective/too-late copy.** Validity is displayed only after a notice exists (`sprayer-hygiene-card.tsx:317-323`).
- **Drift exposure has no estimate label or wind band.** The Siting tab prints a raw `×factor` and km (`apiary-desk.tsx:777-790`).
- **No fallout attribution.** Smoke taint and standing are separate facts; no loss line ties strength/honey loss to a spray event (`apiary-desk.tsx:171-196`).
- **No itemized standing ledger.** Neighbours desk shows band and outlook only (`neighbours-desk.tsx:123-154`).
- **Raw ids printed.** Notice rows show `fieldId` and `apiaryId` verbatim (`sprayer-hygiene-card.tsx:312-313`).
- **AI trace has no apiary domain.** Spray/notify calls are not grouped (`src/_astro/src/game/decision-trace.ts:5-103`).

## Proposed UX

- **Spray window board** on the Apiary desk: each scheduled application as a row with field name, bloom stage, distance to nearest hive, wind band and a read-only legality chip (allowed / blocked / warned) with the pollinator reason spelled out. Reuse `StatusCard` and the existing buffer/distance readouts.
- **Notice composer.** Reuse the **action dialog** with field, recipient and lead-time controls. As lead time changes, a plain summary reads "effective before 14:00" or "too late"; Confirm states effective/too-late before sending. The notice receipt keeps field, recipients, sent time and outcome.
- **Hive adjacency card.** Hives sorted by distance, drift-exposure estimate with wind band and uncertainty, buffer certification state, and "distance not published" (never 0 m) where unavailable.
- **Spray dialog.** Wind band, buffer distance, bloom stage and the pollinator warning before confirm; the preview shows drift exposure as an estimate and the standing consequence.
- **Standing ledger.** Standing value with a trend and the last five changes, each with its event and a link. A fallout receipt keeps colony, strength lost, honey lost, standing hit and the notice status at application time.
- **Journal + recap.** Alert when a neighbour spray is scheduled and when a hive sits within drift distance; recap separates coordinated from careless sprays.
- **Empty state.** "No spray windows nearby. Hives are clear of scheduled applications."

## Data and server needs

- Typed spray projection (desk slices are `unknown` at the wire, `src/_elysia/app/src/protocol.ts:2742`): windows, bloom stage, distance to hive, wind band, legality with reason.
- Notice composer read: recipients, lead-time requirement, effective-before time and effective/late outcome.
- Drift exposure estimate with wind band, plus an explicit "not published" state for unknown distance.
- Standing change ledger with event links and fallout rows (strength, honey, standing, notice status).
- Redaction: neighbour contact details and raw neighbour ids stay behind the desk; show contact role and field name.

## Accessibility

- Standing as number + label + trend, never color; lead time in hours and a plain sentence ("too late").
- Wind km/h, distances m, money currency; notices announced to screen readers with field, time and status.
- Reduced motion: board does not flash; fallout uses a static receipt; no sound-only spray warning.
- 360 px: board rows and composer stack with no horizontal overflow; Notify/Move/Spray ≥44 px.
- Axe-clean with composer open; standing announced as "standing 64, falling" matching visible text.

## Player mental model and learnability

- **Prerequisites:** bees forage on blooming crops, spray drift can reach hives, neighbours share the landscape.
- **Likely misconception:** a notice is mere courtesy. The composer shows effective vs too late and the receipt repeats it.
- **First success:** send a timely notice and see drift exposure drop on the hive card.
- **Teaching order:** window → bloom + adjacency → legality → lead time → drift exposure → fallout/standing.
- **Safe practice:** Practice mode; first spray is a neighbour's with a notice already drafted.

## Usability risks

- **Notified badge trusted after a late notice** - prevention: badge reads "protected" only when lead time met, else "late"; recovery: receipt timeline.
- **Moving hives looks free** - prevention: dialog shows move stress and recovery days; recovery: hive card tracks recovery.
- **Standing loss unexplained** - prevention: every change links to its fallout; recovery: ledger history.
- **Trust risk: drift shown as precise** - prevention: label estimate with wind band; recovery: receipt shows actual damage.
- **Notify disabled with no reason** - prevention: "no pollinator contact" or "notice already sent"; recovery: board shows contact and history.
- **Unknown distance shows 0 m** - prevention: "distance not published"; recovery: board marks the field unavailable.

## Emotional experience and pacing

- **Before:** neighbourly vigilance.
- **During:** urgency as the window narrows.
- **After:** relief when the notice lands; heavy, attributable regret when it does not.
- **Peak and ending:** a spray with no hive harm; the standing ledger at season close. Remove vague guilt with no receipt.

## Juice and feedback moments

- **Notice delivered** (level 1): chip flips to "protected", exposure eases; reduced motion: chip/value only; sound: none.
- **Window passes safely** (level 2): row closes with a soft check, hives stay green; reduced motion: static check; sound: distant sprayer, opt-in.
- **Fallout receipt** (level 2): lines count up — strength, honey, standing; reduced motion: final lines; sound: none, no fanfare for harm.

## Open questions

- How long does a notice remain effective — day, application or whole window?
- Does the player ever control the sprayer, or is it always a neighbour?
- How recoverable should standing be after fallout?

## Acceptance criteria

- [ ] A student can complete the core task without JSON or tool names.
- [ ] Every expensive/irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Spray board shows bloom stage, hive distance, wind and legality.
- [ ] Bloom spray beside hives blocked or warned with a reason.
- [ ] Timely notice reduces exposure; late notice does not.
- [ ] Standing changes itemized and linked to cause.
- [ ] Unknown distance says "not published", never 0 m.
- [ ] 360 px, no overflow, axe clean with composer open.

## Core dependencies (out of scope)

- Pollinator legality, off-target drift, spray exposure, fallout standing and bee-hazard yield factor are engine-owned.
- Whether a notice suppresses exposure, and for how long, is engine behavior; the UI never promises protection the engine does not apply.
- Low-drift buffer certification thresholds are catalog values.
- Honey grade and settlement remain engine authority.
