# Combine settings - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/32-combine-settings-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Equipment desk already reads condition, fuel, header/loss fields, power match, service, repair and calibration, and the crop desk reads harvest readiness and moisture bands, but no combine setting is adjustable anywhere in the player UI, no header can be chosen in the harvest order, and nothing previews a lever's effect on loss or cracked grain before booking.

## What the prompt asks for

- **Know before you book:** maturity, trafficability, machine condition, fuel, settings, header state, operator qualification and work window in one readiness read.
- **Keep the machine ready:** service, repair, parts, calibration and fuel, each with the downtime it costs.
- **Tune for crop and condition:** concave, fan, rotor, sieve and ground speed inside engine bounds, with the loss trade-off visible.
- **Match the header:** crop scope, power need, switch time and a rock trap that protects the rotor.
- **Time the pass:** work window, moisture, shatter, frost and operator skill at completion.
- **Settle honestly:** loss-adjusted yield, test weight and grade, cracked grain, lot value and the machine ledger.
- **Judge the year:** settings used per crop against the losses they produced.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Readiness before booking | partial | partial | no | `crop-desk.tsx:2054` harvest-readiness card; `machine-dossier.ts:1253` field conditions; `work-window.ts:57` window math |
| Machine header (condition, fuel, header, operator, service, grounding) | partial | partial | no | `equipment-desk.tsx:1232` dossier; `:814` fuel card; `:1423` service; header only inside the dossier at `:1340` |
| Settings levers with bounds | no | partial | no | Harvest form exposes only machine and operator (`action-catalog.ts:259`); no `concave/fan/rotor/sieve/groundSpeed` reference in `src/_astro/src` |
| Loss meter by cause | partial | partial | partial | `machine-dossier.ts:1223` header loss rows; `crop-desk.tsx:2165` alert-text explanations |
| Header card (crop scope, power, switch time, rock trap) | partial | partial | no | `equipment-desk.tsx:1299` power check; `:554` header id read off the machine record |
| Timing card (window, moisture, shatter, frost, skill) | partial | partial | no | `crop-desk.tsx:2080` moisture gauge; `work-window-strip.tsx:14` exists but is used only at `perennial-desk.tsx:482` |
| Repair card (quote, parts delay, downtime, paused orders) | partial | partial | no | `equipment-desk.tsx:721` quote entries; `:1565` repair & resume; `machine-dossier.ts:277` repairQuote |
| Harvest report / receipt | partial | partial | partial | `action-dialog.tsx:883` receipt stage; `settlement-preview.ts:175` ticket |
| Season view settings vs losses | no | no | no | No settings history anywhere; `season-recap.tsx` has no combine section |
| Empty state | partial | no | no | Generic desk empties; no harvest-specific "check the machine and the field window first" state |

Legend: **Guided Farm** = the `/game` Office desks and action dialogs; **Manual** = the `/play` tool browser; **AI cockpit** = the `/ai` run view and its linked transcripts. yes = present and specific; partial = a related surface exists but a prompt requirement is missing; no = absent in the current source.

## Gaps

- **No lever controls at all.** `action-catalog.ts:259` gives the harvest order only `machine_id` and `operator`; there is no concave, fan, rotor, sieve or speed input, and no reference to `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm` or `sieveOpeningMm` in `src/_astro/src`, although the engine accepts them (`registry-work-order-harvest.ts:58`).
- **No header choice in the harvest order.** The header id is only read back from a machine record in the Equipment dossier (`equipment-desk.tsx:554`), so the player cannot pick a header, see its crop scope, or meet the "Not compatible" grouping the prompt asks for.
- **"Header & loss" is a read-only label sweep.** `machine-dossier.ts:1223` maps whatever keys match `SETTINGS_KEY` (`:1055`) into label/value rows with suffix-guessed units (`:1132`); there are no bounds, no recommended default and no cause split between header, rotor, cracked grain and moisture.
- **The Machine care wizard hides blocked work.** `machine-care-wizard.tsx:34` filters to `entry.available` actions only, so a repair the farm cannot do now simply vanishes instead of saying why.
- **The machine header is not a header.** Condition and fuel sit in the dossier, the header sits in a separate section, and the operator is never shown with the machine (`equipment-desk.tsx:1232`-`:1598`).
- **Loss explanations are alert scrapers.** `crop-plan.ts:928` collects alert messages that mention the field id; it cannot say which loss cause a setting produced.
- **The harvest receipt does not repeat the settings.** `action-dialog.tsx:898` summarizes the chosen fields and `:905` shows at most four `*Cents` details, so the "settings actually used, loss lines settled" receipt is missing.
- **The work-window strip is orphaned.** `work-window-strip.tsx:14` is rendered only by the perennial desk (`perennial-desk.tsx:482`), so annual harvest timing has no strip.
- **No season comparison.** Nothing stores or displays settings per crop against resulting losses.

## Proposed UX

Primary flow, one dialog at a time and never more than one layer open:

1. **Field card** shows a readiness badge, a one-line window (`workWindowText`), trafficability and moisture band, with a single primary verb, `Harvest`.
2. **Harvest order dialog** runs as stages: *Field → Machine & header → Settings → Timing → Review → Receipt.*
   - *Machine & header:* a machine picker row with condition, fuel, operator and grounded state; a header picker grouped by crop scope with incompatible headers kept in the list under "Not compatible" and the reason written out; a header card with crop scope, power need, switch time and rock-trap state.
   - *Settings:* five rows - concave (mm stepper), fan (rpm stepper), rotor (rpm stepper), sieve (select of accepted positions), ground speed (bounded slider with a km/h chip). Each row shows the engine min-max-step-default, a plain one-line explanation, a `Reset to recommended` action, and a small three-line loss preview (header, rotor, cracked grain) marked `(estimate)`.
   - *Timing:* window days left, moisture against market and safe-storage bands, frost note, operator skill.
   - *Review:* one compact ticket - header, settings, estimated loss, repair downtime if grounded, fuel at the current setting - before the confirm button.
   - *Receipt:* settings used, loss lines by cause (settled), fuel and wear lines, lot quantity, and `Harvest another field`.
3. **Equipment desk** gains a `Harvest tuning` section that appears only when a combine is selected, plus a persistent one-line machine header (condition, fuel, header, operator, next service, grounding) above it.
4. **Season table** lives one layer down in the harvest report drawer: crop, settings, header, loss by cause, downtime and repair cost.

Keep the loss meter to four rows with icon plus word plus value, a text summary by default and a table toggle.

## Data and server needs

- Expose the existing harvest inputs and header in `action-catalog.ts` extra inputs, with bounds, units and defaults through `fieldHintFor` (`action-fields.ts:1289`).
- Publish recommended per-crop settings, rock-trap state and parts delay in the machine observation (the dossier already merges `context.machines` records at `equipment-desk.tsx:536`).
- Operator qualification and skill on the worker/work-order projection, shown beside the operator picker.
- A pre-harvest loss estimate per setting is an engine model; if it is not published, every preview line must read `not measured` rather than 0.0.
- Post settings and loss-by-cause on the harvest receipt details so the in-dialog receipt can repeat them.
- Season comparison needs a settings/loss history in the observation or records; otherwise it stays an honest unavailable row.

## Accessibility

- Keyboard path: map → field card → Harvest → machine/header/settings/timing → Review → confirm, with Tab moving lever by lever in field order, arrow keys changing a bounded value, Enter booking and Escape returning focus to the field card.
- Every lever has an accessible name matching its visible label and unit ("Concave, millimetres"); steppers are 44 px targets.
- Loss rows and warning states carry an icon and a word, never colour alone; the moisture gauge is `(estimate)`-labelled as at `crop-desk.tsx:2083`.
- At 360 px the levers and loss preview stack in one column with no horizontal overflow; axe-clean on the settings stage and the receipt.
- Reduced motion removes the gauge and loss-bar animation while the final values remain; numbers use tabular figures and always show mm, rpm, km/h, %, bu/ac and $.

## Player mental model and learnability

- **Prerequisites:** a combine separates grain from straw; settings trade loss against damage; a header is crop-specific; machines wear and break.
- **Likely misconception:** "more speed means more done." The speed row must show loss and cracked grain rising as speed rises, before the player books.
- **First success:** harvesting one field and reading a report that names where the bushels went.
- **Teaching order:** readiness, then one lever, then header, then timing, then repair and recovery.
- **Safe practice:** the preview is a dry run and every lever has a recommended reset; practice mode has no settlement.

## Usability risks

- **A lever looks adjustable but changes nothing** - prevention: only engine-accepted levers are enabled, and an unavailable one says "not available on this machine" under the control; recovery: the receipt shows what actually changed.
- **Loss is blamed on the wrong cause** - prevention: the report separates header, rotor, cracked grain and moisture loss; recovery: the loss breakdown and the settings used.
- **The loss preview is read as settled** - prevention: preview numbers carry `(estimate)` and the settled report repeats them only after the pass; recovery: the report names each cause.
- **A missing loss value reads as zero loss** - prevention: an unpublished cause shows `not measured`, and the total says what it excludes; recovery: the text summary lists measured causes.
- **Downtime is a surprise** - prevention: the review shows the parts delay and downtime days; recovery: the paused-orders list resumes after repair.

## Emotional experience and pacing

- **Before:** focused readiness - the machine and the window.
- **During:** the concentration of tuning by feel and by meter, one lever at a time.
- **After:** pride in a clean sample, or honest frustration when a rock wins.
- **Peak and ending:** the first tuned harvest report is the peak; the season comparison is the ending. Remove the feeling that settings are decorative.

## Juice and feedback moments

- **Settings applied** (level 1): the loss preview moves with each lever; reduced motion: static preview; sound: none.
- **Harvest report** (level 2): the loss bars settle one by one and land on the settled numbers; reduced motion: final numbers; sound: a combine wind-down, opt-in.
- **Breakdown** (level 2): the machine tile shows the down badge and the blocking order; reduced motion: static badge; sound: one low note, opt-in.
- **Season comparison** (level 3): two cycles settle side by side; reduced motion: final table; sound: a warm chime, opt-in.

## Open questions

- How many settings can a student tune before it becomes a spreadsheet?
- Should the loss meter be live during the pass or only in the report?
- Is the header choice best taught as a refusal or as a priced mistake?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every combine lever is either adjustable with a visible effect or explicitly unavailable.
- [ ] The header card states crop scope, power and switch time before the harvest order.
- [ ] The harvest report separates header, rotor, cracked-grain and moisture losses.
- [ ] A rock strike costs repair time and money and appears in the ledger.
- [ ] A grounded machine pauses its work orders and resumes them after repair.
- [ ] The work window is revalidated when a queued order runs.
- [ ] The operator's skill is shown on the order and reflected in completion.
- [ ] Fuel, wear and repair post to the ledger.
- [ ] The season view compares settings by crop with the resulting losses.
- [ ] No raw tool name, engine id or JSON appears on the settings stage, header card or report; the machine and header are named as the player knows them.
- [ ] Every lever is bounded, unit-labelled and defaulted to the recommended setting; an out-of-band entry shows its error at the lever and cannot reach Review.
- [ ] A test names the receipt: changing ground speed changes the previewed rotor loss and cracked grain before booking.

## Core dependencies (out of scope)

- Settings loss, rotor loss, cracked grain, header mismatch and rock outcomes are engine models.
- Machine wear, breakdown, repair quotes, parts delay and downtime are engine authority.
- Work windows, trafficability, dry-down and shatter are engine models.
- The settings schema is engine-owned; the UI must not expose a lever the engine rejects.
