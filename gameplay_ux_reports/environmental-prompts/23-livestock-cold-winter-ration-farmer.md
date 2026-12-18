# Livestock cold winter ration - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/23-livestock-cold-winter-ration-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Animals desk already shows wind chill in °C, a cold-danger flag, forage cover days, a ration card with completeness and a "missing" line, a bedding-age badge and a housing panel (`src/_astro/src/components/game/animals-desk.tsx:1763-1819,567-666,2263-2277,3081-3203`), and warnings say "check shelter, bedding and unfrozen water" (`src/_astro/src/game/season-plan.ts:335-336`). The strongest new finding is a contradiction inside that surface: the Grazing panel prints `Forage cover N day(s)` (`animals-desk.tsx:1795-1802`) while the Reserves card explicitly says `Days of cover: Not published - no daily herd consumption is published beside the reserve, so cover days are not computed here` (`:2599-2602`). Two cards therefore disagree about whether cover days exist. There is no winter card with a cold-stress gauge, no species cold uplift line on the ration, no bedding stock or warmth rating, no per-feed/bedding cover redraw and no winter recap; the server indexes these fields untyped (`src/_elysia/app/src/protocol.ts:3935-3967`; `src/_elysia/app/src/sessions/observation.ts:5978-5980`).

## What the prompt asks for

- Cold forecast and wind-chill beside feed/bedding reserves and housing capacity, so shortfall is visible days ahead.
- Species cold uplift added to demand honestly, with the herd card explaining why the ration rose.
- Winter housing and bedding allocation as real actions with capacity, cost and a settled effect.
- Stress index and dangerous threshold surfaced before any mortality, with the reducing action still available.
- Cover days shown per feed and bedding, with shortages as warnings and plans rather than surprise deaths.
- Season recap showing whether preparation changed the outcome.
- Winter card with temperature, wind-chill and a four-step cold-stress gauge with danger threshold.
- Ration panel with normal requirement, cold uplift by species, total offer and extra cost.
- Housing panel with pens showing capacity, occupants, warmth and bedding status; a full pen says so.
- Pen picker showing `Barn A · 32 of 40 · sheltered`, bounded steppers defaulted to the day's need, and a buy dialog with price per unit.
- In-dialog receipt with pen, quantity, cost posted and cover days before → after.
- Housing assumptions (e.g. heated water) labelled where the engine assumes them.
- Keyboard path, icon+text wind-chill/stress/danger, tabular °C/km/h/kg/days, 360 px, 44 px targets.
- Brief Manual forms and AI-cockpit views with uplift demand, reserves, calls and rejected reasons.

## Current UX support

Legend: yes = a dedicated, labelled player-facing surface; partial = the value is reachable through a generic row, badge or card; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cold forecast and wind-chill | partial | partial | partial | `animals-desk.tsx:1773-1775` `Wind chill {n} °C`; `play/weather-card.tsx:93-101` low/high/rain chips; `weather-strip.tsx:43-67` day cells. |
| Four-step stress gauge with danger threshold | no | no | no | `ConditionGauge` `animals-desk.tsx:668-693` is a 0–100 condition gauge, not cold stress; cold danger is a line `:1784-1786`. |
| Cold-danger before mortality | partial | partial | partial | `animals-desk.tsx:1784-1786`; `season-plan.ts:335-336`; `src/_astro/src/game/language.ts:485` "Animals are in dangerous cold. Add shelter, bedding or feed." |
| Species cold uplift line on ration | no | no | no | `RationCard` `animals-desk.tsx:567-666` shows completeness %, missing line and production-dip clock, no uplift. |
| Feed/bedding/water reserve days | partial | no | no | Grazing cover days `:1795-1802`; Reserves card says not computed `:2599-2602`; `herd-plan.ts:514-526` reserve estimates with defaults `:477-478`. |
| Housing capacity, occupants, warmth | partial | partial | no | `animals-desk.tsx:3081,3168-3203,3293` housing rows; `:3293` "No housing capacity reported."; no warmth rating. |
| Bedding allocation action and cost | partial | partial | no | `animals-desk.tsx:2263-2267` "Bedding {n}d" and headroom `:2268-2271`; no quantity stepper or cost preview. |
| Winter housing move with capacity preview | no | no | no | No place action; housing rows only. |
| Buy feed with price per unit | partial | partial | no | Generic shop/buy action in `src/_astro/src/game/action-catalog.ts`; no winter dialog with price + cover delta. |
| Full pen disabled with visible reason | partial | n/a | n/a | `animals-desk.tsx:3132-3133` `title={a.reason ?? a.description}`; no pen picker to disable. |
| In-dialog receipt with cover before → after | no | no | no | Generic `Tool receipt` (`game-ui.tsx:489-490,543-568`). |
| Housing assumptions labelled | no | no | no | No heated-water or model-assumption text on any housing row. |
| Empty / not-published states | yes | partial | partial | `animals-desk.tsx:598-604,2070-2074,3293`; `game-ui.tsx:213-226` `NotPublished`. |
| Raw enabling tools / ids | partial | partial | partial | `animals-desk.tsx:2273-2277` raw enabling-tool badge, `:1734` "Next step: {enablingTool}", `:1985` herd id. |
| Accessibility | partial | n/a | n/a | `aria-label` sections `:600,676,1804,2507,2588`; tabular `:631,970,2530`; buttons 24–36 px (`button.tsx:21-31`); reduced motion `global.css:216-236`. |
| Season recap prepared vs unprepared | no | no | no | `src/_astro/src/game/season-recap.ts:393-452` weather rows only. |

## Gaps

- **Two cover-days truths.** `animals-desk.tsx:1795-1802` publishes `Forage cover {n} day(s)` with tone cut-offs, while `:2599-2602` says cover days are not computed because no daily consumption is published. One of these must be wrong or differently scoped; today the player has no way to tell which.
- **No stress gauge.** Cold danger is a bare `yes` row (`animals-desk.tsx:1784-1786`) and the only gauge is a 0–100 condition gauge (`:668-693`). The four-step gauge with a marked dangerous threshold the prompt asks for does not exist.
- **Uplift is invisible.** `RationCard` (`:567-666`) has no normal-versus-uplift split, so the player cannot see why the ration rose or what the extra cost is.
- **Bedding is an age badge, not an allocation.** `:2263-2267` shows "Bedding 8d" with a destructive tone above 7 days (`:2266`), but there is no type, quantity, daily consumption, warmth or cost. There is no "dry/bedded" state change with a settled effect.
- **Housing has no capacity action.** `:3168-3203` lists pens; `:3293` says capacity is not reported in some states. No pen picker with `32 of 40 · sheltered`, no move with a capacity check and no full-pen reason.
- **No buy flow in the winter context.** Generic buy actions do not show price per unit and the cover days a purchase buys.
- **No assumptions labelled.** The prompt's heated-water assumption has no text; the player cannot tell what the model does for them.
- **Raw enabling tools.** `:2273-2277` and `:1734` print raw tool strings; `:1985` prints herd ids.
- **No recap and no reconciliation.** `language.ts:485,487` gives plain cold/cold-wet codes, but no history names cold exposure and the shelter in place; `season-recap.ts:393-452` has no winter block.

## Proposed UX

- **Add a Winter card to the existing Animals desk**, not a new desk. Temperature, wind chill in °C, a four-step cold-stress gauge with the danger threshold marked, and a `what changed since yesterday` line. Beside it a `herd response` row with its own source label, separate from the weather gauge.
- **Fix the cover-days contradiction.** Publish one authoritative `coverDays` per feed/bedding/water with `basis` and `atTodayDemand` label, and redraw it when the cold uplift changes. Remove or scope the "not computed" line (`animals-desk.tsx:2599-2602`) so only one story is told.
- **Ration panel with an uplift line.** `Normal 22 kg → winter 28 kg (+6 kg cold uplift for cattle, estimate) · extra cost $X`. Keep the completeness % and production-dip clock already in `RationCard` (`:567-666`).
- **Housing panel with real actions.** Pen rows show capacity, occupants, warmth and bedding status; the picker reads `Barn A · 32 of 40 · sheltered`. A full pen stays in the list disabled with `40 of 40 places taken`, and the panel offers a move-out with the exposed herd shown (`entity-options.ts:34-139` is the grouping pattern).
- **Bedding and buy dialogs.** Bedding type and a bounded quantity stepper defaulted to the day's need, with warmth and cost previewed; buy feed shows price per unit and `cover days 2 → 6`. Both end on the existing receipt stage (`action-dialog.tsx:1043-1108`) with pen, quantity, cost and cover before → after.
- **Assumptions and alert.** Add a plain line `Housing assumes heated water; no extra heat is modelled for open pens`, or `not published` where the engine does not model it. A cold alert names the herd, wind-chill, threshold and the one action still available, and journals the choice.
- **Recap `Winter` block.** Prepared versus unprepared days, mortality line with cold exposure and shelter in place, feed/bedding spend.
- **Primary flow:** Winter card → notice uplift and short cover → ration/housing/bedding → preview → confirm → receipt → next-day settled response → recap.

## Data and server needs

- Project a typed winter block on the herd: `lowTempC`, `windChillC`, `stressLevel`, `dangerThreshold`, `speciesUpliftKg`, `coverDaysByResource`, `housingAssumptions`, each with `basis`. `HerdView` types `beddingDry?`/`coldDanger?` only (`protocol.ts:3948-3949`); `coverDaysRemaining` rides the index signature at `:3966`, and `herdWorkDeskView()` publishes no cover/bedding fields (`observation.ts:2648-2662`).
- Reconcile the two cover-day projections at the server boundary so the client receives one authoritative value (`animals-desk.tsx:1795-1802` vs `:2599-2602`).
- Project pen views with `capacity`, `occupants`, `warmth`, `beddingStatus`, `fullReason`, and a move quote with cost and exposure; keep under `previewDetails` caps (`preview-details.ts:4-8,20-64`).
- Project bedding type/quantity options with unit and daily need; add a buy quote with price per unit and cover-days delta.
- Add a winter decision record (ration/bedding/housing/buy/accept) with a cold-driven loss cause so the recap can attribute; keep inside the 14-field cap (`records.ts:167,216-232`).
- Redaction: herd data are session data; keep provenance to the allowlist in `src/_elysia/app/src/redact.ts:25-45`.

## Accessibility

- Keyboard path: winter card → ration/housing panel → confirm, with `useFocusTrap` (`use-focus-trap.ts:7-59`) restoring focus to the card. Add an unconditional Escape close from the dialog (`action-dialog.tsx:262-271` handles only dirty forms).
- Wind-chill, stress level and danger carry text and an icon, not colour alone; the gauge's accessible name is its level and the danger threshold in words.
- °C, km/h, kg, days and money use tabular figures (`animals-desk.tsx:631,970,2530`); estimates are marked.
- Reduced motion: the stress gauge snaps to its value and falling snow is decorative; `global.css:216-236` disables keyframe classes.
- Plain words for wind-chill, uplift and cover days, with first-use tooltips; add glossary entries (none exist today).
- 360 px: winter card, reserve strip and housing panel fit one column with no horizontal overflow, pen rows ≥44 px (current buttons 24–36 px, `button.tsx:21-31`).
- Axe: not run in this static pass. Check labelled pen pickers, the gauge's accessible name, disabled full-pen reasons in text and focus return.

## Player mental model and learnability

- **Prerequisites:** animals burn more energy when cold, need dry bedding, and can be harmed by wind-chill.
- **Likely misconception:** cold only means "feed a bit more". The stress gauge and cover strip make bedding, shelter and silent nightly reserve draw visible.
- **First success:** bedding down a pen on the first frost and seeing the stress level drop a step with the cost settled.
- **Teaching order:** cold day → uplift → bedding → housing → wind-chill danger → reserves, through one mild snap.
- **Safe practice:** Practice mode with a small herd; actions are reversible within the day and purchases are previewed.

## Usability risks

- **Housing assumed heated when it is not modelled** - prevention: state exactly what the model assumes and mark gaps unavailable rather than benefits; recovery: the detail panel lists assumptions.
- **Herd status disagrees with the cold card** - prevention: one source per number with a visible label; recovery: a reconciliation line explains any difference (the current cover-days contradiction at `animals-desk.tsx:1795-1802` vs `:2599-2602` is a live example).
- **Cover days read as a promise** - prevention: label `at today's demand` and show uplift separately; recovery: the projection redraws when demand changes.
- **A cold death blamed on disease** - prevention: the mortality line names cold exposure and shelter in place; recovery: history attributes each loss.
- **Trust risk — contradictory cover days and raw codes** - prevention: publish one cover value and translate `enablingTool` strings (`animals-desk.tsx:2273-2277,1734`); recovery: the receipt and history reconcile.
- **A full pen disabled with no reason** - prevention: keep it in the picker with `40 of 40 places taken` and default-skip it (`entity-options.ts` pattern); recovery: list occupants and offer a move out.

## Emotional experience and pacing

- **Before:** watchfulness — the forecast is in and there is time to prepare.
- **During:** steady caretaking, with a real decision when the barn or bedding runs short.
- **After:** quiet pride when the herd comes through, and a sober accounting when it does not.
- **Peak and ending:** the coldest night survived with cover in place is the peak; the winter recap is the ending. Remove panic — no red flashing and no loss without a named cause.

## Juice and feedback moments

- **Frost warning arrives** (level 1): the winter card steps in with the wind-chill value and the uplift line; reduced motion: values appear in place; sound: none.
- **Bedding settles** (level 2): the pen badge goes from "dry" to "bedded" and the stress gauge eases one step; reduced motion: badge and final gauge; sound: soft straw rustle, opt-in.
- **Cold snap survived** (level 3, earned): the recap counts nights and animals kept once; reduced motion: static recap; sound: low warm tone, opt-in.
- **Full pen refused** (level 1): the picker row nudges once and the reason expands; reduced motion: reason auto-expands and takes focus; sound: none.

## Open questions

- Should the species uplift read as a percent, a kg figure, or both?
- How early can a cold snap be forecast before it becomes noise rather than a warning?
- Should bedding be a daily allocation or a one-off purchase with automatic draw-down?
- Which of the two current cover-day surfaces is authoritative, and can they be reconciled without an engine change?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name, an enabling tool string or a herd id.
- [ ] Every expensive or irreversible action has a preview and a confirmation and ends in a receipt.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The winter card shows cold forecast, wind-chill and the danger threshold before losses.
- [ ] The species cold uplift appears as an explicit line, not folded into one number.
- [ ] Housing capacity and bedding stock are checked and shown before a move or allocation.
- [ ] Cover days are visible per feed and bedding, labelled `at today's demand`, and redraw when uplift changes; only one authoritative value is shown.
- [ ] A cold-driven loss names its cause and the shelter in place that night.
- [ ] Housing assumptions are labelled where the engine assumes them.
- [ ] The pen picker shows capacity, occupants and warmth; quantities are bounded, unit-labelled steppers defaulted to the day's need.
- [ ] A full pen is a disabled option reading `40 of 40 places taken`, with a move-out offered.
- [ ] At 360 px the Animals desk has no horizontal overflow, controls are 44 px, axe is serious/critical clean, and focus returns to the winter card.
- [ ] A test names the behaviour: cover days redraw on a cold uplift change and a cold-driven loss names shelter in place.

## Core dependencies (out of scope)

- Cold uplifts, winter rations, bedding multipliers, housing effects, the cold-stress index and mortality are engine calibration; the UI displays them.
- The nightly herd pass owns consumption, condition and mortality; the UI previews and reports.
- Weather generation decides the cold snaps and wind-chill; the UI attributes them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
