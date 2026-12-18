# Hay windrow and weather - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/56-hay-windrow-weather-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and the closest of this batch to the prompt's loop. The Equipment desk carries a real windrow section: each windrow shows crop, status, rain-hit badge, rain-risk days, moisture with a safe-moisture target gauge, quality gauge, days curing, cure advice and an estimated bale window ("bale in ~2 d (est.)" or "no bale window in the 14-day outlook (est.)"), with Rake and Bale buttons and an empty state (`src/_astro/src/components/game/equipment-desk.tsx:2738-2832`). Curated `mow-forage`, `rake-forage` and `bale-forage` actions exist with plain descriptions, including "wet or unfinished windrows are refused" (`src/_astro/src/game/action-catalog.ts:283-314`). Baled forage lots show quantity, moisture, quality, heating and combustion risk badges and value (`equipment-desk.tsx:2845-2880`), and `storageGuidance()` explains the 18% forage safe band and combustion risk (`src/_astro/src/game/lot-quality.ts:893-932`). Gaps remain at the decision seam: the Bale button is disabled with no reason text on the face (`equipment-desk.tsx:2815-2827`), there is no dedicated bale dialog showing storage free capacity and provenance, no mint receipt inside a dialog, no combustion alert naming the capped loss, and the weather strip states "Today only - the engine publishes no future-day verdict" (`src/_astro/src/components/game/weather-strip.tsx:163-169`), which limits the prompt's rain-band-before-bale fantasy. Windrow and lot ids are printed in `font-mono` (`equipment-desk.tsx:2750,2858`).

## What the prompt asks for

- A windrow card with moisture, drying trend, rain risk and feed budget before a cut.
- Cutting whose starting moisture comes from seeded weather, not a declared quality label.
- A Night pass that dries windrows and charges spoilage independently, visible each morning.
- A bale action that refuses wet hay, respects storage capacity, records provenance and mints an ordinary hay lot.
- Bounded, attributed combustion loss instead of a silent disappearance.
- A season recap comparing early, on-time and late bales in feed, cash and loss.
- A bale dialog with windrow and storage-lot pickers showing moisture and free capacity, defaulting to the first lot with room.
- A refusal stage naming the safe threshold and the next check, and an in-dialog mint receipt.
- Deal visible before commitment: weather-derived moisture, threshold, free capacity and expected loss, each labelled estimate or settled.
- Empty state, plain copy for curing/windrow/provenance/combustion, and work orders with machine, operator and shift.
- Accessibility: number + unit + threshold, arrow + words for trend, 360 px stacked dialog, 44 px targets, axe clean.

## Current UX support

Legend: yes = dedicated labelled surface; partial = reachable through a generic card, form or log; no = absent from the current client.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Windrow moisture and safe threshold | partial | partial | partial | `src/_astro/src/components/game/equipment-desk.tsx:2767-2792` shows `%`, days curing and a moisture gauge with `target={windrow.safeMoistureMaxPct}`; no threshold number in text. |
| Drying trend with arrow and words | no | no | no | `equipment-desk.tsx:2794-2799` gives cure advice and an estimated bale window, not a trend arrow or dry-down rate. |
| Rain risk before a cut or bale | partial | partial | partial | `equipment-desk.tsx:2759-2766` shows rain-hit and rain-risk badges; `weather-strip.tsx:163-186` offers seeded bands only. |
| Cut a windrow from seeded weather | partial | partial | partial | Curated `mow-forage` action (`src/_astro/src/game/action-catalog.ts:283-291`); no cut preview of starting moisture. |
| Night cure visible next morning | no | no | no | No morning cure delta is rendered; `equipment-desk.tsx:2768` shows a static `daysCuring` count. |
| Bale action with refusal | partial | partial | partial | Curated `bale-forage` action says wet/unfinished windrows are refused (`action-catalog.ts:306-314`); the button is disabled with no reason (`equipment-desk.tsx:2815-2827`). |
| Storage capacity in bale dialog | no | no | no | `action-fields.ts:328` gives `mow-forage` only crop/acres; no storage-lot picker for bale-forage. |
| Provenance on minted lot | no | no | no | Baled lot row shows crop, kg, moisture, quality and value (`equipment-desk.tsx:2853-2877`), no provenance stamp or receipt. |
| Combustion risk with capped loss | partial | partial | partial | Heating/combustion badges (`equipment-desk.tsx:2865-2870`) and risk copy (`src/_astro/src/game/lot-quality.ts:893-932`); no capped loss amount or cause alert. |
| Hay storage / feed budget | partial | partial | partial | Forage lots list quantity and value (`equipment-desk.tsx:2845-2880`); no feed budget beside them. |
| Season recap by bale timing | no | no | no | `src/_astro/src/game/season-recap.ts:810-816` has no forage-timing panel. |
| Named pickers, no raw ids | no | partial | partial | `equipment-desk.tsx:2750,2858` prints field and lot ids in `font-mono`. |
| Estimates labelled | partial | partial | partial | "Multipliers are estimates, not a settlement" (`equipment-desk.tsx:2834-2841`) and "(est.)" bale window (`:2796-2798`); moisture itself has no estimate/settled tag. |
| 360 px / 44 px / axe | partial | n/a | n/a | `src/_astro/src/components/ui/button.tsx:21-31` gives h-6 to h-9 controls, below 44 px. |

## Gaps

- **The refusal has no reason on the face.** The Bale button is `disabled={!baleForageAction.available}` with no explanatory text (`equipment-desk.tsx:2815-2827`), even though the action description promises a wet-hay refusal (`action-catalog.ts:308-310`). A disabled option with an invisible reason is exactly the UI2 anti-pattern.
- **No bale dialog.** No picker for windrow and storage lot, no free capacity and no expected-loss stage exists; `action-fields.ts:328` only maps optional crop/acres for mowing, and the bale action sends only `field_id` from the card (`equipment-desk.tsx:2820-2823`).
- **No mint receipt or provenance.** The lot row (`equipment-desk.tsx:2853-2877`) has no dialog-local receipt; the shared receipt (`src/_astro/src/components/game/action-dialog.tsx:1043-1129`) does not stamp provenance or storage slot.
- **No combustion alert with a cap.** Badges show risk (`equipment-desk.tsx:2865-2870`) and `lot-quality.ts:893-932` names microbial heating, but no amount, cause or cap is rendered; `src/_astro/src/game/language.ts:1024` has a "wet bales can self-heat and combust" code, not a receipt.
- **No drying trend.** Cure advice is prose; there is no arrow, dry-down rate or reading age (`equipment-desk.tsx:2794-2799`), so one reading can be trusted for the whole day.
- **No reliable rain band.** The weather surface refuses future-day verdicts (`weather-strip.tsx:163-169`), so "bale just before the rain" cannot be shown with an honest probability.
- **No feed budget or timing recap.** `season-recap.ts:810-816` has no early/on-time/late bale comparison.
- **Raw ids.** Field and lot ids are printed (`equipment-desk.tsx:2750,2858`) instead of named pickers.

## Proposed UX

- **Keep the windrow card as the Forage desk's centre.** Add a numeric threshold line ("Safe at 18% - now 22%"), a trend arrow + words and a reading age beside the moisture gauge (`equipment-desk.tsx:2783-2792`). Keep rain-hit and rain-risk badges but state when the band was made and that it is an estimate.
- **Replace the disabled Bale with a visible reason.** When the action is unavailable, keep it listed with "Too wet to bale - above 18% · will keep curing tonight" and one enabled alternative (Rake / Wait and check tomorrow). The refusal stays in the journal (`src/_astro/src/components/game/journal-panel.tsx:129`).
- **Bale dialog with pickers and a deal block.** Reuse the entity-picker options (`src/_astro/src/game/entity-options.ts:171`): windrow picker shows moisture and status; storage-lot picker shows free capacity and defaults to the first lot with room. Review shows weather-derived moisture (settled) against the safe threshold, free capacity, provenance to be stamped and expected loss if refused (estimate), each labelled. Confirm mints the lot.
- **In-dialog mint receipt.** Keep the lot, moisture, provenance stamp and storage slot on screen after Confirm with `Do another field`, reusing the receipt stage pattern (`action-dialog.tsx:1043-1129`).
- **Combustion alert.** When a lot heats, show an alert card naming the lot, the moisture that caused it, the capped loss and what remains; the storage card updates behind it. Never a silent bushel loss.
- **Planner and recap.** Cut and bale are work orders with machine, operator and shift in `work-orders-desk.tsx:222-248`; `season-recap.ts:810-816` gains an early/on-time/late bale panel with feed, cash and loss.
- **Empty state:** "No hay in storage. The first cut window is on the weather strip - check the drying trend before you cut."

## Data and server needs

- Project into the forage view: `dryingTrendPctPerDay`, `readingAge`, `safeMoistureMaxPct` as a number, `storageFreeCapacity`, `provenanceStamp`, `expectedLossIfRefused` and `combustionCapKg` with cause. The server already publishes windrow moisture, quality and bale-window estimate (`equipment-desk.tsx:2767-2799`).
- Keep moisture weather-derived; never accept a caller-declared label (`src/_astro/src/game/lot-quality.ts:893-932` explains the class, it does not compute the value).
- Provide a rain band with uncertainty and timestamp or state plainly that none is published (`weather-strip.tsx:163-186`); the UI must not invent a shower.
- Give windrow and lot pickers display names from `entity-options.ts:171` so no id is printed (`equipment-desk.tsx:2750,2858`).
- Keep seed redaction in previews (`src/_elysia/app/src/sessions/preview-details.ts:8,30`).

## Accessibility

- Keyboard path: windrow card → Bale dialog → storage lot → Review → mint receipt, with focus restored to the windrow (`action-dialog.tsx:282-285`).
- Moisture is number + unit + threshold line, never a colour band alone; trend is arrow + words; combustion risk is icon + text + number; the storage list works without the barn illustration.
- Tabular figures for moisture %, kg, days and currency; reading age marked; estimates tagged.
- Reduced motion: moisture steps to its new number; no gauge animation (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: bale dialog stacks moisture, threshold and capacity above a sticky footer; controls ≥44 px — current buttons are h-6/h-9 (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean with the bale dialog open; the moisture value's accessible name includes unit and threshold and matches visible text.
- Plain copy: add Curing, Windrow, Provenance and Combustion to the glossary; none of these terms is defined there today (`src/_astro/src/game/glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** hay must dry before baling; wet hay heats in storage.
- **Likely misconception:** "Hay that looks dry is safe" or "rain only matters at cutting." The numeric moisture and the heated-lot card correct both.
- **First success:** baling at the right moisture and seeing a clean lot with provenance in the barn.
- **Teaching order:** cut → cure → moisture/threshold → bale → storage → spoilage or combustion.
- **Safe practice:** a small practice windrow with a dry forecast and a generous storage lot.

## Usability risks

- **One reading trusted all day** - prevention: reading age and trend on the card; recovery: dialog re-reads current moisture. Today no age or trend is shown (`equipment-desk.tsx:2794-2799`).
- **Wet hay baled to save time** - prevention: refusal states threshold and expected loss; recovery: windrow keeps curing. The current disabled button gives no reason (`equipment-desk.tsx:2815-2827`).
- **Storage overflow at bale time** - prevention: free capacity on the dialog; recovery: free or sell a lot. No capacity is shown today.
- **Provenance assumed editable** - prevention: recorded at bale time; recovery: receipt is the truth.
- **Trust risk: threshold is a gauge target, not a statement** - prevention: print "safe at 18%" as text beside the gauge (`equipment-desk.tsx:2783-2792`); recovery: dialog restates the settled value.
- **Missing moisture read treated as dry** - prevention: show "moisture not read" with `NotPublished`, never 0% (`src/_astro/src/components/common/game-ui.tsx:209-219`).

## Emotional experience and pacing

- **Before:** opportunity — the grass is ready and the forecast has a gap.
- **During:** sky-watching tension as moisture falls slowly; the dialog stays calm (level 1).
- **After:** satisfaction from a barn of good hay, or the sting of a hot bale with a clear cause.
- **Peak and ending:** the peak is baling just before the rain; the ending is the winter feed budget. Remove spreadsheet fatigue — a few numbers, each deciding something.
- Do not celebrate an ordinary bale as a milestone; reserve level 3 for a first clean harvest (`src/_astro/src/game/juice.ts:7-16`).

## Juice and feedback moments

- **Overnight cure** (level 1): moisture falls with a short tick and the trend updates; reduced motion: final number; sound: none.
- **A bale is minted** (level 2): the lot appears with provenance stamp and moisture; reduced motion: static lot; sound: soft bale drop, opt-in.
- **Combustion alert** (level 2): the lot card heats with an amber warning and capped loss; reduced motion: static card; sound: one low warning note, opt-in.
- No particle or screen-shake treatment for combustion; it is a serious loss, not a spectacle.

## Open questions

- How many windrows can one desk show before it becomes a list rather than a field?
- Should spoilage be visible before a lot is opened, or discovered on use?
- How harsh should a first-time combustion event be while remaining teachable?
- Can a drying trend be believed at all when the weather surface withholds future-day verdicts (`weather-strip.tsx:163-169`)?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Windrow moisture, trend and rain risk are visible before cutting and baling.
- [ ] The bale action refuses wet hay with a plain reason and the threshold on the button.
- [ ] The bale dialog shows storage capacity, provenance and labelled expected loss.
- [ ] Spoilage and combustion are attributed to a lot and its moisture, with a capped loss.
- [ ] No raw windrow or lot id appears; both are pickers showing moisture and free capacity.
- [ ] Moisture is unit-labelled and read-only, with reading age and threshold beside it.
- [ ] The bale ends in an in-dialog mint receipt or a refusal with the next check.
- [ ] At 360 px the dialog stacks with no overflow, targets are 44 px and axe is serious/critical clean.
- [ ] A test names the wet-hay refusal and asserts no lot is minted.

## Core dependencies (out of scope)

- Drying physics, safe-moisture bands, spoilage and the combustion cap are engine-owned; the UI displays their results.
- Seeded daily weather drives windrow moisture; the UI shows the weather-derived value and never accepts a declared label.
- Storage capacity, lot provenance and the ordinary hay lot are engine authority.
- Any value the engine does not publish keeps `NotPublished` with a reason, never a guessed number.
