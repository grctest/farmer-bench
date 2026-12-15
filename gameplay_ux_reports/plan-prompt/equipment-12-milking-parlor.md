# Milking parlor - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-12-milking-parlor.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Dairy desk and the herd Milk room already show tank temperature with the engine's marks, cooler state, dump share, withdrawal, milk holds, SCC, mastitis cases, milking counts and qualified crew, and the parlor is a real catalog machine with stall gating and calibration; but there is no milking session, no cadence choice, no per-cow view, no summary receipt and no tank headroom, and the actual milking economy settles in the Night tick.

## What the prompt asks for

- Milking as a rhythmic daily ritual with a clear start, a readable session and a satisfying summary.
- Herd health visible per cow: milk, SCC, components, mastitis flags and withdrawal holds.
- Milk-quality protection: a treated cow is held back, a full tank stops milking, and discarded milk has a visible cost.
- The 2x versus 3x cadence trade-off taught through mastitis risk and labour time.
- The parlor's condition, service, breakdown, repair and winter lay-up kept in the same flow.
- Guided Farm: a Morning/Evening milking card with a cow queue, a parlor-readiness chip and one Start; a summary card; a mastitis alert card; a milk-hold list.
- Manual: a milking work order with cow selection, stall count, frequency and operator; parlor settings; repair and lay-up; the bulk-tank gauge.
- AI cockpit: a milking job view with cow selection, cadence, per-cow results, holds, tank state and rejected attempts with reasons.
- Failure recovery for over-capacity, a full tank, no operator, broken parlor, mastitis/withdrawal, cold start, rejected repair, and retries that never double-post milk.
- Crew duty and standing schedule, robotic milker handoff, and every automated session logged with exceptions.
- Accessibility: keyboard table and radio group, icon + text + colour states, reduced motion, units, a non-hover SCC explanation, 360 px layout, axe-clean summary.
- A session preview showing expected litres (estimate), hours, mastitis risk and tank headroom before Start, and a summary receipt with a next-session action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Morning/evening milking card with queue and Start | partial | no | no | Milk room panel (`animals-desk.tsx:1032-1154`); dairy badges and per-herd room (`dairy-desk.tsx:88-301,304-417`); the milking verb is the generic `collect` action (`action-catalog.ts:418-427`); no session Start |
| Cadence 2x/3x with mastitis-risk and time trade-off | no | no | no | The handler exists (`livestock-husbandry.ts:930-976`, including the 3x note at 971) but no tool or UI exposes it; `milkingsPerDay` is not in the herd view |
| Session preview: cows, hours, expected litres, risk, tank headroom | no | no | no | Generic action dialog only (`action-dialog.tsx:428-510`); tank headroom is not projected |
| Live session with stalls and per-cow meters | no | no | no | No stall data in the protocol; stalls are engine-only (`registry-livestock.ts:1318-1345`) |
| Session summary reconciling litres, SCC, held cows, tank temperature | partial | no | no | SCC and dump share readouts (`dairy-desk.tsx:178-254`); no summary receipt or "what changed" list |
| Mastitis flag with treat path and withdrawal | partial | partial | no | Treat action (`action-catalog.ts:572-580`); cases shown (`dairy-desk.tsx:215-220`); withdrawal text (`64-81,269-275`); no alert card or per-cow detail |
| Milk-hold list with countdown | partial | partial | no | Hold readout (`dairy-desk.tsx:247-254`); sale gate (`dairy-plan.ts:398-447`); no grouped hold list or clear path |
| Parlor condition, service, repair, lay-up | partial | partial | no | Generic machine dossier (`equipment-desk.tsx:1355-1400`) and calibration board (`1662-1740`); liner hours (`registry-livestock.ts:1850-1852`); no parlor-specific page |
| Full tank blocks milking | partial | partial | no | Engine clamps held units to tank capacity (`livestock-tick.ts:581-590`); capacity is not in the UI; no block message |
| Operator picker with reasons | partial | partial | no | Qualified-crew count (`dairy-desk.tsx:221-224`); worker `parlorQualified` (`people-desk.tsx:389-400`; `crew-plan.ts:1019-1049`); no picker |
| Records: milking, treatment, discarded milk | partial | partial | no | Generic journal; no dairy logs |
| AI milking job view | no | no | partial | Generic decision trace (`RunDetail.tsx:580`; `decision-trace-panel.tsx:163-230`); no milking view |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- No milking session. `collect` is a generic herd action (`action-catalog.ts:418-427`); there is no cow set, cadence, operator picker, preview, progress or summary.
- Cadence is unreachable. `setMilkingLivestock` exists (`livestock-husbandry.ts:930-976`) but is not registered as a tool or catalog action, and no view publishes `milkingsPerDay`; the 2x/3x trade-off exists only in engine comments.
- Tank headroom is missing. `tankCapacityL` is computed in the engine (`livestock-tick.ts:479-490,581-590`; `dairy-operations.ts:531`) but `ParlourCrewView` carries only `tankTempC` (`protocol.ts:3518-3530`), so neither the herd page nor the dairy desk can say "1,340 of 2,000 L".
- Stalls and throughput are invisible. The parlor's 6 stalls gate a session (`registry-livestock.ts:1318-1345`) but no view shows capacity, cows waiting or a busy state.
- Mastitis cases are declared but not projected: `ParlourCrewView` in `protocol.ts:3526` has `mastitisCases`, while the engine's parlourCrew projection (`observe.ts:2711-2717`) omits it, so the Animals panel falls back to "not published" (`animals-desk.tsx:1117-1120`).
- Nothing is per-cow. SCC, components and holds are herd-level (`dairy-desk.tsx:209-254`; `herd-plan.ts:1233-1253`), even though the engine tracks per-cow detail (`livestock-detail-tick.ts:154`).
- No summary receipt, no "what changed" reconciliation, no journal link from the session.
- The dump is not a player verb: `lifecycle-verbs.ts:96-108` says no player-initiated dump exists; the engine grades and dumps automatically (`dairy-operations.ts:641-660,691-737`). The UI shows a dump share but not its money cost.
- The parlor is a generic machine. Vacuum/liner drift is a calibration consequence (`machine-dossier.ts:447`; engine `registry-livestock.ts:1652-1660,1962`), but no parlor page ties stalls, condition, repair, lay-up and milking together.
- Operator selection is absent; qualification is a count on the dairy desk, not a named picker with reasons.
- The full-tank block has no UI: milking is silently clamped rather than refused with pickup/dump next steps.
- AI cockpit has no milking steps, exceptions or per-cow results.

## Proposed UX

- **Milking card** (Guided): cows due, tank headroom, cows on hold, parlor readiness and one primary `Start milking`. A cadence chip reads `2x` or `3x` with the trade-off in words ("3x: about +15% milk, more mastitis risk and more hours").
- **Milking session dialog:** a cow table with row checkboxes defaulted to every due cow, held cows grouped under "On hold" with their countdown and excluded from the tank, a cadence radio group, and an operator picker grouped by availability with each disabled option's reason underneath. The preview shows cows, estimated litres (labelled estimate), operator hours, mastitis-risk wording and tank headroom.
- **Session view:** six stall tiles fill, each with a text status and a per-cow meter; a high-SCC cow gets a lane flag with a Treat link, not a stall.
- **Summary receipt:** litres, average SCC, cows held, milk discarded with reason, operator hours, tank temperature and a "what changed" list, with `Start next session` and links to each flagged cow.
- **Milk room:** a tank gauge with volume and temperature, the hold list grouped with countdowns, and the mastitis inbox card.
- **Parlor asset page:** stalls, liner hours, vacuum/calibration status, condition, service, repair and winter lay-up, with a capacity note.
- **Full tank:** the session is refused before it starts with `Arrange a pickup or dump milk` and both actions inline.
- Primary flow: Milking card -> session dialog -> defaults -> preview -> Start -> stalls -> summary -> treat/next session.

## Data and server needs

- Project tank capacity, milk volume and headroom in `ParlourCrewView` or the herd view (`livestock-tick.ts:479-490` already computes them).
- Project `mastitisCases` from the engine's parlourCrew block so the declared protocol field is real (`observe.ts:2711-2717`).
- Register a cadence action (`set_milking`) or a `manage_dairy` verb and publish `milkingsPerDay` in the herd view.
- Add per-cow rows (milk, SCC, withdrawal, hold, mastitis) to the herd detail projection from the existing engine detail tick.
- Add stall count, session cows, busy state and liner hours to the parlor machine view.
- Return the full-tank, busy, over-capacity and operator refusals as structured next steps with the enabling tool.
- Add a session summary block to the settled collect result (litres, SCC, held, discarded, hours, tank temperature).
- If a player dump is added, expose it with volume bounded by tank contents, reason chips and a required confirm; until then show the graded auto-dump and its money.
- For the AI cockpit, tag milking steps and surface per-session exceptions (hold, full tank, mastitis).

## Accessibility

- Start is the only primary action; cow rows are checkboxes operated with Space; cadence is a radio group; Tab runs cows, cadence, operator, preview, Start.
- Escape from a running session asks before aborting and returns focus to the Start card.
- Mastitis and hold states use icon + text + colour; the SCC tooltip text is also in the accessible description, never hover-only.
- Reduced motion stops stall animation and meter tweening; the session timer is never the only progress cue.
- Units (L, %, days, $) are always shown; at 360 px the stall tiles and cow table stack; 44 px targets on Start and checkboxes; axe clean with the summary open.

## Player mental model and learnability

- **Prerequisites:** the student knows cows produce milk daily, that a sick cow can be treated, and that treated milk must not enter the tank.
- **Likely misconception:** more milking is always more milk. The cadence preview must show the output gain beside mastitis risk and labour time.
- **First success:** run the guided session (cows preselected, 2x, one Start) and read a summary that reconciles litres, SCC and tank temperature.
- **Teaching order:** start a session -> read the summary -> understand holds -> choose 2x or 3x -> treat a flagged cow -> coordinate the tank.
- **Safe practice:** the first session is fully guided, and a retried session never milks the same cow twice into the tank.

## Usability risks

- **Milking a cow on withdrawal hold** - prevention: held cows are visibly excluded with a reason and countdown; recovery: the treat/clear path in the cow drawer.
- **Starting with a full tank** - prevention: the session is blocked with "Arrange a pickup or dump milk"; recovery: both actions sit in the refusal.
- **Reading a high-SCC cow as a stall** - prevention: a lane flag with a Treat link; recovery: the mastitis inbox card.
- **Trusting the live litres before they settle** - prevention: the live meter is labelled in progress and the summary is authoritative; recovery: the "what changed" list matches the records log.
- **A held cow looking like a stalled cow** - prevention: hold cows are grouped under "On hold" with their countdown; recovery: the cow drawer's treat/clear path.
- **A disabled operator with no reason** - prevention: every unavailable milker carries its reason ("off shift", "injured"); recovery: a crew shortcut or a queued session with its next step.
- **Dumping milk with no sense of loss** - prevention: the dump confirm shows litres, money and reason chips; recovery: the pickup action sits beside it.

## Emotional experience and pacing

- **Before:** calm routine at dawn, checking who is due and who is held.
- **During:** a steady rhythm watching stalls fill, with a small jolt at a mastitis flag.
- **After:** quiet completion and the satisfaction of a clean summary.
- **Peak and ending:** the session summary is the peak; the tank gauge and next session are the ending. Remove the rush and the fear of contaminating the tank.

## Juice and feedback moments

- **Session starts** (level 2): stall tiles light one by one and meters begin; reduced motion: tiles appear filled; sound: pump start, opt-in.
- **Mastitis flag** (level 1): the cow's tile gets a marker and the inbox card slides in; reduced motion: static marker; sound: none.
- **Tank gauge fills** (level 2): the gauge rises toward the pickup line; reduced motion: numeric update; sound: none.
- **Summary posted** (level 2): litres, SCC and held cows count to final values; reduced motion: final values; sound: soft chime, opt-in.

## Open questions

- Is 2x versus 3x a real decision with the current labour and mastitis numbers, or does one dominate?
- Can a student connect a mastitis flag to its likely cause (stall hygiene, cadence) from the cow drawer?
- When should the game push a tank pickup - at a fill percentage, or when the session queue predicts overflow?

## Acceptance criteria

- [ ] A student can run a milking session without reading JSON or a tool name.
- [ ] Cows on withdrawal are visibly excluded from the tank with a reason and a countdown.
- [ ] The cadence choice shows its mastitis-risk and time trade-off before confirming.
- [ ] A full tank blocks the session with a pickup/dump next step.
- [ ] The session summary reconciles litres, SCC, held cows and tank temperature.
- [ ] Every session posts to the journal and the records log and can be inspected.
- [ ] A broken parlor shows downtime and repair options and never silently completes a milking.
- [ ] Retrying a failed session does not double-post milk or money.
- [ ] No raw tool name, JSON or cow id appears on the card; cows are named or tagged and the operator is a named picker.
- [ ] The cow set, cadence and operator are defaulted, and every disabled cow or milker states its reason.
- [ ] The preview shows expected litres (labelled estimate), hours, mastitis risk and tank headroom before Start.
- [ ] A dump previews litres and money lost and requires confirmation.
- [ ] The session ends in the summary receipt with a next-session action.
- [ ] At 360 px the stalls and cow table have no horizontal overflow and axe is clean with the summary open.

## Core dependencies (out of scope)

- The exact per-cow milk curve, SCC response, mastitis rates, component math and tank-cooling physics are engine-owned; the UI displays their outcomes.
- Stall count and throughput limits must come from the engine; the UI must not promise capacity the simulation does not enforce.
- Vacuum/liner calibration exists only if the engine consumes it; otherwise the settings panel shows read-only status.
- Repair quotes, downtime, auction fees and depreciation are engine economics.
