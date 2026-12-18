# Frozen-ground-variance farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/24-frozen-ground-variance-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with the mechanics partly visible and the authorisation state invisible. The manure wizard reads frozen ground and snow cover into a winter warning, asks the player to type setback distances, previews raw N/P/K rates as estimates, fixes incorporation to `incorporated_within_1_to_4_days`, and lets a breach be committed with the plain note "Apply anyway - the engine reduces efficacy and records a violation" (`src/_astro/src/components/game/manure-spread-wizard.tsx:87-96,139,315-323,351,369`; `src/_astro/src/game/manure-plan.ts:457-463,409-430`). Credited nutrients after settlement are published per application (`src/_elysia/app/src/sessions/observation.ts:1169-1176`, `src/_elysia/app/src/protocol.ts:2948-2949`). What is absent is the state comparison the prompt is built on: the recorded winter-spread variance is not published to any UI, the preview has no credited column, incorporation is not schedulable, and the "one violation recorded" appears only as one line on the latest application. Notably, a `varianceEnablingTool` exists in the observation (`src/_elysia/app/src/sessions/observation.ts:1957,1994`) but it refers to a whole-farm-plan variance tool (`get_farm_plan_variance`), not the winter manure-spread `emergency_dnr_variance` — so it cannot stand in for the recorded variance this prompt needs.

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
- No raw tool name, JSON or field id; the field is named and the caller note is separated from the recorded state.
- Tonnes, N/P/K kilograms, metres and hours carry units and bounds; the credit is labelled an estimate until settlement.

## Current UX support

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Frozen-ground warning before spread | partial | yes | no | `spreadWindow` warns on `ground_frozen` `src/_astro/src/game/manure-plan.ts:457-463`; carried into the wizard `src/_astro/src/components/game/manure-spread-wizard.tsx:141-145`; no field-card banner |
| Recorded variance state shown beside the note | no | no | no | No manure variance slice; `varianceEnablingTool` is for the whole-farm plan `src/_elysia/app/src/sessions/observation.ts:1957,1994` |
| Caller note never authorises | partial | yes | no | Wizard has no variance field `src/_astro/src/components/game/manure-spread-wizard.tsx:87-145`; the tool argument lives only in the raw form |
| Setback distance and reduction | partial | yes | no | Player types distances `src/_astro/src/components/game/manure-spread-wizard.tsx:87-96,315-323`; checks `src/_astro/src/game/manure-plan.ts:409-430`; setback warning `:537-560` |
| Setback lines on a map | no | no | no | No map surface draws setbacks; only typed distances in the wizard |
| Incorporation timing matters | partial | yes | no | Method fixed to `incorporated_within_1_to_4_days` `src/_astro/src/components/game/manure-spread-wizard.tsx:139`; engine efficacy cut is not shown before commit |
| Incorporation timer card | no | no | no | No scheduling surface; the wizard prefills the method only |
| Applied versus credited preview | partial | partial | no | `nutrientPreview` shows raw rate × tonnes as an estimate `src/_astro/src/game/manure-plan.ts:376-408`; no credited column in the wizard |
| Credited nutrients after settlement | yes | yes | no | `efficacyFactor` and `setbackBreach` published per application `src/_elysia/app/src/sessions/observation.ts:1169-1176`; protocol fields `src/_elysia/app/src/protocol.ts:2948-2949` |
| Violation recorded once and visible | partial | partial | no | One line on the last application; no violation card or journal record |
| Storage and mass ledger | yes | yes | no | `storageGauges` and `massStrip` `src/_astro/src/game/manure-plan.ts:48,346` |
| Pre-commit blocked reason | yes | yes | no | "Apply anyway - the engine reduces efficacy and records a violation" `src/_astro/src/components/game/manure-spread-wizard.tsx:369`; setback warnings `:315-323` |

## Gaps

- **The winter variance is invisible.** The engine matches a recorded `emergency_dnr_variance` record, but no observation slice publishes it. The only `varianceEnablingTool` in the server names `get_farm_plan_variance` (`src/_elysia/app/src/sessions/observation.ts:1957,1994`), a whole-farm-plan variance that is not the winter-spread authorisation — so the player cannot tell an active variance from an expired one or from none.
- **Setbacks are self-reported.** The wizard asks the player to type distances (`src/_astro/src/components/game/manure-spread-wizard.tsx:87-96`), and `setbackChecks` interprets them (`src/_astro/src/game/manure-plan.ts:409-430`); a typo changes the verdict and there is no map line to check against.
- **No credited column before commit.** `nutrientPreview` computes only `rate × tonnes` as an estimate (`src/_astro/src/game/manure-plan.ts:376-408`); the efficacy percent, setback reduction and incorporation cut are not folded into a credited figure in the preview, though the settled values exist (`src/_elysia/app/src/protocol.ts:2948-2949`).
- **Incorporation is not a choice.** The prefill fixes the method (`src/_astro/src/components/game/manure-spread-wizard.tsx:139`), so a late-incorporation lesson cannot be practised and the timer the prompt asks for does not exist.
- **One violation line at most.** The Land Return panel mentions efficacy on the latest application (`src/_astro/src/components/game/manure-desk.tsx:623-668`), but there is no violation record card, no deduplicated count and no journal entry.
- **No frozen-ground banner on the field card**, only inside the wizard after it is opened (`src/_astro/src/game/manure-plan.ts:457-463`).
- **No nutrient arithmetic explanation.** `nutrientPreview` labels the total an estimate but does not show why the credited number would differ from the applied number.

## Proposed UX

Reuse the **manure desk**, **manure spread wizard**, the existing **wizard receipt** and **journal**; add a variance card and a credited column inside the wizard, not a new desk.

- **Field card**: frozen/thawed chip, slope, setback lines (or "setback distances not published - enter them from the map"), last application date and credited nutrients from `efficacyFactor` (`src/_elysia/app/src/protocol.ts:2948-2949`).
- **Variance card**: `Variance for this crop year: active · issued day 12` or `none` or `expired day 340`, beside a caller note field marked `unverified - a note never authorises a winter spread`, with a sentence on how a real variance is obtained. Do not reuse `varianceEnablingTool` (`get_farm_plan_variance`) for this state; it is a different program (`src/_elysia/app/src/sessions/observation.ts:1957`).
- **Manure wizard, Amount step**: applied/credited preview as two aligned columns with the efficacy percent between them and a reason line (`setback breach -50%`, `late incorporation -30%`, `winter cut`), the credit labelled an estimate.
- **Incorporation control**: an hours stepper bounded to the deadline, with the efficacy at each delay previewed and a note that skipping it cuts the credit at settlement — replacing the fixed prefill (`src/_astro/src/components/game/manure-spread-wizard.tsx:139`).
- **Violation record card**: date, field, rule and penalty, one row per breach, deduplicated by date and rule, linked from the field card and the journal. The existing "Apply anyway" note (`src/_astro/src/components/game/manure-spread-wizard.tsx:369`) becomes the pre-commit warning that this consequence will be recorded once.
- **Empty state**: "No applications this season. Choose a field and a manure source to see a preview."
- Primary flow: notice the frozen chip → open the wizard → choose field and tonnes → see applied vs credited with reasons → claim a variance (shown unverified) → confirm → receipt with credited nutrients and exactly one violation or none.

## Data and server needs

- Publish the recorded winter-spread variance state (kind, issued year, active/expired) in the observation; the current `varianceEnablingTool` is for the farm plan, not this rule (`src/_elysia/app/src/sessions/observation.ts:1957,1994`).
- Publish setback distances per field, or accept the player's entry with an explicit `entered, not measured` label (`src/_astro/src/game/manure-plan.ts:409-430`).
- Include `efficacyFactor`, `setbackBreach` and credited N/P/K in the dry-run preview; the settlement side already publishes them (`src/_elysia/app/src/protocol.ts:2948-2949`).
- Publish the incorporation deadline and the efficacy at a given delay from the engine rule.
- Return a `violationRecorded` flag with date and rule from the application result so the receipt can say "one violation recorded" without the UI counting.
- Keep nutrient arithmetic engine-owned; the UI never recomputes the credit.

## Accessibility

- Keyboard path: field picker → tonnes → incorporation → preview → confirm; focus returns to the field card after a refusal.
- Frozen status and violations are icon plus text plus color, never a blue or red tint alone; the frozen banner's accessible name includes ground temperature when published.
- Tonnes, kilograms of N/P/K, hours and metres carry units in tabular figures with applied and credited aligned.
- At 360 px the two nutrient columns stay aligned without horizontal overflow; spread, schedule and cancel controls at least 44 px.
- Reduced motion: the credit simply settles to its final number; no spreading animation.
- Axe-clean with the wizard and violation card open; names match visible content ("Apply anyway", "Credited nitrogen"), not tool names.

## Player mental model and learnability

- **Prerequisites:** manure carries nutrients, frozen ground changes the risk, and water bodies are protected.
- **Likely misconception:** that a typed note authorises anything, or that the tonnes you spread are the nutrients you get.
- **First success:** seeing the credited number come in below the applied number and reading exactly why.
- **Teaching order:** summer spread → frozen ground → variance → setback → incorporation → violation record.
- **Safe practice:** practice mode on a field with a generous setback; a breach is costly but never destroys the save.

## Usability risks

- **Applied is mistaken for credited** - prevention: two columns with the efficacy percentage between them; recovery: the field card keeps both numbers.
- **A self-attested variance is assumed accepted** - prevention: the state reads active/expired/none beside the note, which is labelled unverified; recovery: the card says how to obtain a recorded variance.
- **A violation is duplicated or missing** - prevention: one record card keyed by date and rule; recovery: the journal lists every record.
- **Trust risk: full credit despite a breach** - prevention: credit always reflects the published `efficacyFactor` (`src/_elysia/app/src/protocol.ts:2948`); recovery: the violation record explains the cut.
- **A disabled spread hides the setback rule** - prevention: the button names the boundary distance and the required setback; recovery: the field map keeps the line with an alternate field offered.
- **A zero-value row is read as missing** - prevention: print a zero credit as `0 kg` and an unpublished state as `not published`; recovery: the settled application row reconciles every nutrient.

## Emotional experience and pacing

- **Before:** confidence — the field needs the manure and the note is written.
- **During:** tension as the frozen banner, the setback line and the incorporation clock all appear.
- **After:** consequence — the credit is lower and the reason is specific.
- **Peak and ending:** the peak is the credited number dropping below the applied number; the ending is a compliant spread or a knowingly priced breach. Remove the feeling that compliance is arbitrary.

## Juice and feedback moments

- **Frozen-ground chip appears** (level 1): a frost icon with the ground temperature and the winter-spread requirement; reduced motion: static chip; sound: none.
- **Nutrient credit settles** (level 2): the applied line stays and the credited line settles under it with the efficacy percentage; reduced motion: final numbers; sound: none.
- **Violation posts** (level 2): a record chip settles with the date, field and rule; reduced motion: static chip; sound: one low note, opt-in.
- **Held exploit: a breach still credits full nutrients** (level 3): a static "Finding: credit did not follow efficacy" banner holds the field row until acknowledged; reduced motion: same banner; sound: none — never a reward.

## Open questions

- Should a breach ever be blocked outright, or is "committable but costly" always the better lesson?
- Is the variance a player action — applying and waiting — or only a state event that happens to the farm?
- How much nutrient arithmetic can a student read before the preview becomes a spreadsheet?
- Why does the observation publish a farm-plan `varianceEnablingTool` but no winter-spread variance, and can the latter be projected without exposing enforcement data?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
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

- The winter-spread assessment and the variance-active check are engine authority; the UI can only display the recorded variance state.
- The setback and incorporation gates and nutrient crediting are engine calculations settled on application.
- State invariants that keep a breached application valid and recorded are engine checks.
- The existing `varianceEnablingTool` is for whole-farm-plan variance (`src/_elysia/app/src/sessions/observation.ts:1957`), not the winter manure-spread variance; reusing it would be dishonest.
- Publishing the winter variance, credited preview figures and violation records are server projection changes; any unpublished value shows an honest unavailable state instead of a UI estimate.
