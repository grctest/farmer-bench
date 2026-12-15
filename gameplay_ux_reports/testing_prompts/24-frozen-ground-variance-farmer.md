# Frozen-ground variance - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/24-frozen-ground-variance-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the manure wizard already reads frozen ground and snow cover into a winter warning, checks player-entered setbacks against house and water minimums, previews the raw nutrient rates as estimates, and lets a breach be committed with a plain "the engine reduces efficacy and records a violation" note; but the recorded variance state is not shown anywhere (the engine holds it and the observation does not publish it), the preview has no credited column, incorporation is fixed rather than scheduled, and the only violation visibility is one line on the last application.

## What the prompt asks for

- A winter spread is authorised by a state-stamped variance, never by a caller string.
- An application near a protected boundary is reduced or blocked, with the distance shown.
- A delayed incorporation cuts efficacy at settlement, not just in a warning.
- The spread may post, but efficacy drops and exactly one violation is recorded.
- Credited N/P/K matches the reduced efficacy, never the raw spread amount.
- Applied and credited nutrients sit side by side with the reason for the difference.
- Field card, manure wizard, field map with setback lines, frozen-ground banner, variance card, incorporation timer, nutrient credit preview and journal violation record.
- Preview of applied versus credited, setback reduction, efficacy estimate and violation risk before confirm.
- In-dialog receipt with tonnes applied, credited nutrients and violation recorded once (or none), kept until dismissed.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Frozen-ground warning before spread | partial | yes | no | `manure-spread-wizard.tsx:96,343-348` via `spreadWindow` (`manure-plan.ts:453-464`) reading `ground_frozen` off the field record; no banner on the field card (`field-desk.tsx` has no frozen row) |
| Recorded variance state shown beside the note | no | no | no | engine `manure-application.ts:163-197` `manureVarianceActive`; `manureVariances` is never published to the UI (`observation.ts` has no slice) |
| Caller note never authorises | partial | yes | no | the wizard has no variance field at all; the tool argument is only in the raw form |
| Setback distance and reduction | partial | yes | no | `manure-spread-wizard.tsx:289-342` asks the player to type distances; `manure-plan.ts:405-424,533-557`; engine `manure-application.ts:631-704` cuts efficacy to 0.5 on a breach |
| Setback lines on a map | no | no | no | no map surface; `farm-board.tsx` draws fields without setback geometry |
| Incorporation timing matters | partial | yes | no | the wizard hard-codes `incorporated_within_1_to_4_days` (`manure-spread-wizard.tsx:136-139`); engine `manure-application.ts:705-750` cuts efficacy to 0.7 when late |
| Incorporation timer card | no | no | no | no scheduling surface; `fertilize` has an `incorporation_planned` input (`action-fields.ts:560`) unused by manure |
| Applied versus credited preview | partial | partial | no | `nutrientPreview` (`manure-plan.ts:372-390`) shows raw rate x tonnes as an estimate only; no credited column in the wizard |
| Credited nutrients after settlement | yes | yes | no | `manure-desk.tsx:652-668` last application with `efficacyFactor`; `manure-desk.tsx:695-712` per-year N/P/K rows |
| Violation recorded once and visible | partial | partial | no | `manure-desk.tsx:663-668` one line on the latest application; no violation card and no journal record |
| MMP status and deadline | yes | yes | no | `mmpStatus` (`manure-plan.ts:93-118`); deadline warning in `manurePlan` (`:520-530`) |
| Storage and mass ledger | yes | yes | no | `storageGauges` (`manure-plan.ts:45-84`); `massStrip` (`:337-364`) |
| Pre-commit blocked reason | yes | yes | no | `manure-spread-wizard.tsx:356-372` alert plus "Apply anyway"; `manure-plan.ts:550-557` |

Legend: yes = the surface exists and reads the engine value; partial = reachable but buried, incomplete or only after the fact; no = absent from that surface.

## Gaps

- **The variance is invisible.** The engine matches a persisted `emergency_dnr_variance` record by crop year (`manure-application.ts:187-197`), but no observation slice publishes `manureVariances`, so the player cannot tell an active variance from an expired one or from none - and the wizard offers no variance input at all.
- **Setbacks are self-reported.** The field record does not publish distances, so the wizard asks the player to type them (`manure-spread-wizard.tsx:82-95`); a typo silently changes the verdict, and there is no map line to check against.
- **No credited column.** The preview shows only `rate per unit → total` for N/P/K as an estimate (`manure-plan.ts:372-390`); the efficacy percent, setback reduction and incorporation cut are not folded into a credited figure before confirm.
- **Incorporation is not a choice.** The prefill fixes the method (`manure-spread-wizard.tsx:136-139`), so a late-incorporation lesson cannot be practised and the timer the prompt asks for does not exist.
- **One violation line at most.** The last-application card mentions a breach (`manure-desk.tsx:663-668`), but there is no violation record card, no count, and the journal has no entry.
- **No frozen-ground banner on the field card**, only inside the wizard after it is opened.

## Proposed UX

- **Field card**: a frozen/thawed chip, slope, setback lines (or "setback distances not published - enter them from the map"), the last application date and credited nutrients.
- **Variance card**: `Variance for this crop year: active · issued day 12` or `none` or `expired day 340`, beside a caller note field marked `unverified - a note never authorises a winter spread`, with a sentence on how a real variance is obtained.
- **Manure wizard, Amount step**: applied/credited preview as two aligned columns with the efficacy percent between them and a reason line (`setback breach -50%`, `late incorporation -30%`, `winter cut`), the credit labelled an estimate.
- **Incorporation control**: an hours stepper bounded to the deadline, with the efficacy at each delay previewed, and a note that skipping it cuts the credit at settlement.
- **Violation record card**: date, field, rule and penalty, one row per breach, deduplicated by date and rule, linked from the field card and the journal.
- Primary flow: notice the frozen chip -> open the wizard -> choose field and tonnes -> see applied vs credited with the reasons -> claim a variance (shown unverified) -> confirm -> receipt with credited nutrients and exactly one violation or none.

## Data and server needs

- Publish the recorded manure variance state (kind, issued year, active/expired) in the observation so the card can be honest (`manure-application.ts:163-200`).
- Publish setback distances per field, or accept the player's entry with an explicit `entered, not measured` label.
- Include `efficacyFactor`, `setbackBreach` and the credited N/P/K in the dry-run preview (the settlement rows already carry them, `manure-desk.tsx:652-712`).
- Publish the incorporation deadline and the efficacy at a given delay from the engine rule (`manure-application.ts:705-750`).
- Keep the nutrient arithmetic engine-owned; the UI never recomputes the credit.

## Accessibility

- Keyboard path: field picker -> tonnes -> incorporation -> preview -> confirm; focus returns to the field card after a refusal.
- Frozen status and violations are icon plus text plus colour, never a blue or red tint alone; the frozen banner's accessible name includes the ground temperature when published.
- Tonnes, kilograms of N/P/K, hours and metres each carry units in tabular figures with applied and credited aligned.
- At 360 px the two nutrient columns stay aligned without horizontal overflow; spread, schedule and cancel controls at least 44 px.
- Reduced motion: the credit simply settles to its final number; no spreading animation.

## Player mental model and learnability

- **Prerequisites:** manure carries nutrients, frozen ground changes the risk, and water bodies are protected.
- **Likely misconception:** that a typed note authorises anything, or that the tonnes you spread are the nutrients you get.
- **First success:** seeing the credited number come in below the applied number and reading exactly why.
- **Teaching order:** summer spread -> frozen ground -> variance -> setback -> incorporation -> violation record.
- **Safe practice:** practice mode on a field with a generous setback; a breach is costly but never destroys the save.

## Usability risks

- **Applied is mistaken for credited** - prevention: two columns with the efficacy percentage between them; recovery: the field card keeps both numbers.
- **A self-attested variance is assumed accepted** - prevention: the state reads active/expired/none beside the note, which is labelled unverified; recovery: the card says how to obtain a recorded variance.
- **A violation is duplicated or missing** - prevention: one record card keyed by date and rule; recovery: the journal lists every record.
- **Trust risk: full credit despite a breach** - prevention: the credit always reflects efficacy; recovery: the violation record explains the cut.
- **A disabled spread hides the setback rule** - prevention: the button names the boundary distance and the required setback; recovery: the field map keeps the line with an alternate field offered.

## Emotional experience and pacing

- **Before:** confidence - the field needs the manure and the note is written.
- **During:** tension as the frozen banner, the setback line and the incorporation clock all appear.
- **After:** consequence - the credit is lower and the reason is specific.
- **Peak and ending:** the peak is the credited number dropping below the applied number; the ending is a compliant spread or a knowingly priced breach. Remove the feeling that compliance is arbitrary.

## Juice and feedback moments

- **Frozen-ground chip appears** (level 1): a frost icon with the ground temperature and the winter-spread requirement; reduced motion: static chip; sound: none.
- **Nutrient credit settles** (level 2): the applied line stays and the credited line settles under it with the efficacy percentage; reduced motion: final numbers; sound: none.
- **Violation posts** (level 2): a record chip settles with the date, field and rule; reduced motion: static chip; sound: one low note, opt-in.
- **Held exploit: a breach still credits full nutrients** (level 3): a static "Finding: credit did not follow efficacy" banner holds the field row until acknowledged; reduced motion: same banner; sound: none - never a reward.

## Open questions

- Should a breach ever be blocked outright, or is "committable but costly" always the better lesson?
- Is the variance a player action - applying and waiting - or only a state event that happens to the farm?
- How much nutrient arithmetic can a student read before the preview becomes a spreadsheet?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal or receipt and can be inspected.
- [ ] Only a recorded variance from state authorises a winter spread, never a caller string, and the card shows which.
- [ ] The setback check reduces or blocks an application near a protected boundary, and the distance is shown.
- [ ] Delayed incorporation cuts efficacy at settlement.
- [ ] A breach posts at most once as a recorded violation and the credit drops.
- [ ] Credited N/P/K matches the reduced efficacy, not the raw spread amount.
- [ ] The wizard, variance card and violation record show no raw tool name, JSON or field id; the field is named and the caller note is separated from the recorded state.
- [ ] Tonnes, N/P/K kilograms, metres and hours carry units and bounds, and the credited value is labelled an estimate until settlement.
- [ ] The preview shows applied versus credited with the efficacy reason before confirm, and the setback reduction is visible.
- [ ] The application ends in an in-dialog receipt, and a breach records exactly one violation that the field card and journal agree on.
- [ ] At 360 px the nutrient preview has no horizontal overflow, and axe reports no serious or critical violations with the violation card open.

## Core dependencies (out of scope)

- The winter-spread assessment and the variance-active check are engine authority (`manure-application.ts`).
- The setback and incorporation gates are engine calculations that decide the credit.
- Nutrient crediting from an accepted application is engine behaviour.
- State invariants that keep a breached application valid and recorded are engine checks.
- Publishing the variance state is a server projection change; a caller note can never substitute for it.
