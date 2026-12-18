# Livestock heat load - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/22-livestock-heat-load-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Animals desk already shows a THI number with client tone cut-offs, a wind-chill reading in °C, a heat-danger flag, a drought forage factor and forage cover days in one "Grazing and heat" panel (`src/_astro/src/components/game/animals-desk.tsx:1763-1819`), and the Weather strip shows a heat-dome arming chip with hot-streak and trigger °C (`src/_astro/src/components/game/weather-strip.tsx:123-137`). The notable new finding is that the *weather* side is richer than the *animal* side and the two are never joined: the desk gives `Heat index (THI) 76` with no unit and `Heat threshold 72` with no °C (`animals-desk.tsx:1765-1780`), while the tone thresholds 72/80 are hard-coded in the client (`:1770`). There is no thermal-band chip, no heat card with intake/milk/conception lines, no shelter drawer with relief/cost/duration, no fertility heat share and no heat recap. The server passes herd rows through untyped (`src/_elysia/app/src/protocol.ts:3935-3967`; `src/_elysia/app/src/sessions/observation.ts:5978-5980`), so the missing numbers are engine-owned.

## What the prompt asks for

- Today's maximum and a named thermal band on the herd card, kept separate from the herd's own heat response.
- Heat-adjusted ration visible before feeding, with offered versus consumed reconciled afterwards.
- Shade, fans and cooling actions showing relief, cost, duration and which herd they help before confirmation.
- Conception impact during a hot spell attributed to heat, or an explicit "unavailable" when the engine publishes no figure.
- Condition drift and heat hazards warning while a mitigation action still exists.
- A season recap separating mitigated from unmitigated heat days with losses beside spend.
- Thermal-band chip labelled "weather only", heat card with °C, intake %, kg, milk L and a "what changed since yesterday" line.
- Herd response strip with its own source labels, ration panel with spoilage note, shelter drawer with bounded steppers and disabled units named by the other herd.
- In-dialog receipts for shelter/ration changes with a separate, labelled next-day settled update.
- Warnings for band crossing, cooling capacity assigned elsewhere, condition falling and an unmitigated heat hazard.
- Keyboard/focus, icon+text bands, tabular units, 360 px, 44 px targets and axe-clean.
- Brief Manual forms and AI-cockpit views with band, intake deltas, calls made and rejected reasons.

## Current UX support

Legend: yes = a dedicated, labelled player-facing surface; partial = the value is reachable through a generic row, gauge or warning; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Thermal band labelled "weather only" | no | no | no | `animals-desk.tsx:1765-1772` THI number with client tone, not a named band; `weather-strip.tsx:123-137` heat-dome chip is weather context only. |
| Today's maximum in °C on the herd card | no | no | no | `animals-desk.tsx:1773-1775` shows wind chill °C, not today's maximum; `play/weather-card.tsx:96-98` has `high {n}°C` on the Manual card. |
| Heat response: intake, milk, conception | no | no | no | No such lines in `animals-desk.tsx`; `src/_astro/src/game/herd-plan.ts:58-67` types THI/wind chill/threshold but no intake or milk fields. |
| Heat danger flag | yes | partial | partial | `animals-desk.tsx:1781-1783` `Heat danger: yes`; warnings `src/_astro/src/game/season-plan.ts:332-334` "shade, water and avoid hauling"; `suggestions.ts:233-253` herd heat → water action. |
| Heat-adjusted ration preview | partial | partial | no | `animals-desk.tsx:567-666` RationCard with completeness %, missing line and production-dip clock; no heat uplift line. |
| Offered vs consumed reconciliation | no | no | no | No offered/consumed pair on any animal surface; `herd-plan.ts:514-526` has reserve estimates, not intake settlement. |
| Shade / cooling with relief, cost, duration | no | no | no | Shade appears only in prose (`src/_astro/src/game/voice.ts:36`; `season-plan.ts:333`); "Heat water" action `animals-desk.tsx:2292,2487` has no relief/duration preview. |
| Conception heat share / unavailable | no | no | no | No fertility heat note; `language.ts:500` "Breeding did not settle. Recheck heat and body condition" is a plain code, not a share. |
| Condition drift warning | partial | partial | partial | `ConditionGauge` `animals-desk.tsx:668-693` (0–100); `farm-board.tsx:266-277` health band; no heat attribution. |
| Disabled option with visible reason | partial | n/a | n/a | `animals-desk.tsx:3132-3133` `title={a.reason ?? a.description}` and `:1739-1740`; no shelter units to disable. |
| Empty / not-published state | yes | partial | partial | `animals-desk.tsx:1806-1810` "Not published - this herd row publishes no weather index or forage cover reading."; `game-ui.tsx:213-226` `NotPublished`; reserve badges `:551-553`. |
| In-dialog receipt with separate settled update | no | no | no | Generic `Tool receipt` (`game-ui.tsx:489-490`); no heat-specific receipt or labelled next-day update. |
| Raw ids / client thresholds in player copy | partial | partial | partial | `animals-desk.tsx:1985,3049` herd ids in `font-mono`; tone cut-offs 72/80 are client logic (`:1770`). |
| 360 px / 44 px / reduced motion | partial | n/a | n/a | Tablist + Arrow/Home/End `animals-desk.tsx:1961-2032`; tabular `:394,631,712,754,970`; buttons 24–36 px (`button.tsx:21-31`); `global.css:216-236`. |
| Season recap heat days mitigated vs not | no | no | no | `src/_astro/src/game/season-recap.ts:393-452` weather rows; no heat/spend comparison. |

## Gaps

- **A number without a unit or a band.** `Heat index (THI)` is printed with `String(thi)` and the threshold with `${threshold}` and no °C (`animals-desk.tsx:1765-1780`), while wind chill does carry °C (`:1775`). The 72/80 cut-offs are client tone logic (`:1770`), so the player cannot tell which side is engine truth.
- **Weather and herd never meet.** The heat-dome chip (`weather-strip.tsx:123-137`) is in the Farm summary; the THI row is in the Animals desk. Nothing says "today's band is high and this herd's intake is down because of it".
- **No response lines.** Intake %, kg, milk L and conception chance are absent; `herd-plan.ts:58-67` does not type them, and the server index signature (`protocol.ts:3966`) means even published values would be untyped.
- **No shelter deal.** Shade is advice in prose (`voice.ts:36`; `season-plan.ts:333`), not an action with relief, cost, duration and herd assignment. The "Heat water" chore (`animals-desk.tsx:2292,2487`) has no preview block.
- **No reconciliation or settlement.** Offered versus consumed is not shown, and the next-day settled herd response never arrives as a labelled update.
- **No fertility share.** `language.ts:500` is a generic breeding failure code, not a heat-attributed conception share, and there is no honest "Heat impact unavailable" row.
- **No hazard decision.** `season-plan.ts:332-334` warns but offers no shelter/treat/move/accept choice with the consequence journaled.
- **No recap and no diagnostics.** Even the alert order has no heat threshold row (`src/_astro/src/game/alert-order.ts` has no matching terms), and `suggestions.ts:233-253` only proposes a water action.
- **Accessibility.** The THI row is not announced as a band with "weather only"; buttons are 24–36 px (`button.tsx:21-31`); no 44 px rule on animal cards.

## Proposed UX

- **Add a heat card to the existing Animals desk**, not a new desk. A thermal-band chip with four named bands, today's maximum in °C and the word `weather only`; beside it a separate `herd response` strip with intake %, kg, milk L and condition, each with its own source label. Never blend the two into one number.
- **Ration panel with an uplift line.** Under the existing RationCard (`animals-desk.tsx:567-666`) add `Normal offer 24 kg → heat-adjusted 27 kg (+3 kg uplift, estimate)` and after feeding `Offered 27 kg · consumed 24.4 kg · 2.6 kg left (spoilage note)`. One authoritative consumed figure, with any second source labelled as an estimate.
- **Shelter drawer.** Rows for shade, fans and cooling with relief in the engine's unit, cost, duration and which herds are already assigned. Steppers are bounded with units; a unit assigned to Dairy stays visible and disabled with `with Dairy herd`, and reassign previews the other herd's loss. Reuse `workerOptions` (`entity-options.ts:34-139`) for crew grouping.
- **Breeding heat note.** In the breeding tab, `Conception 42% · heat share −8 points (engine)` or `Heat impact unavailable — not yet reported by the herd model`, with the unpenalised base chance still visible.
- **Hazard card with a choice.** `Heat hazard: band high, condition falling — shelter, treat, move or accept`; each choice previews cost and relief and journals the outcome.
- **In-dialog receipts.** A shelter or ration change ends in the existing receipt stage (`action-dialog.tsx:1043-1108`) with herd, action, relief, cost and duration; the next day's settled response arrives as a separate, labelled update in the inbox (`journal-panel.tsx:39,99-109`).
- **Recap `Heat` block.** Mitigated versus unmitigated heat days, losses avoided and cooling spend, each with settled numbers and `estimate` tags where projected.
- **Primary flow:** Herd card → heat card → ration/shelter drawer → preview → confirm → receipt → next-day settled update → recap.

## Data and server needs

- Project a typed heat block on the herd: `band`, `todayMaxC`, `intakeOfferedKg`, `intakeConsumedKg`, `milkL`, `conceptionHeatShare` (or explicit unavailable reason), `conditionTrend`, each with `basis`. Today only `thi?` and `heatDanger?` are typed (`protocol.ts:3946-3947`); the rest ride the index signature at `:3966`.
- Project shelter options with `relief`, `unit`, `costCents`, `durationDays`, `assignedHerd`, `reassignLoss`; keep them under `previewDetails` caps (`preview-details.ts:4-8,20-64`).
- Publish the band from the engine, not client tone cut-offs (`animals-desk.tsx:1770`); label display guidance separately, as the dairy desk does (`dairy-desk.tsx:171-174`).
- Add a heat decision record (shelter/ration/move/accept) so the recap can compare; keep inside the 14-field cap (`records.ts:167,216-232`) or a typed view.
- Project hazard alerts with cause and enabling action; reuse `explainCode` and the alerts tab (`journal-panel.tsx:39`).
- Redaction: herd data are session data; keep provenance to the allowlist in `src/_elysia/app/src/redact.ts:25-45`.

## Accessibility

- Keyboard path: herd card → heat card → shelter drawer → confirm, with `useFocusTrap` (`use-focus-trap.ts:7-59`) restoring focus to the band chip. Add an unconditional Escape close from the dialog (`action-dialog.tsx:262-271` only handles dirty forms).
- Bands, hazards and costs carry icon and text, never colour alone; band names are words, and the chip's accessible name is its word plus "weather only".
- °C, kg, L, % and money use tabular figures (`animals-desk.tsx:394,631,712,754,970`); estimates sit next to every projected value.
- Reduced motion: band changes and value updates snap to final state; `global.css:216-236` disables keyframe classes.
- Plain copy: explain thermal band, intake and conception on first use; add glossary entries (none exist today).
- 360 px: heat card, response strip and shelter drawer fit one column with no horizontal overflow, and each shelter row is ≥44 px (current buttons 24–36 px, `button.tsx:21-31`).
- Axe: not run in this static pass. Check labelled steppers, disabled-unit reasons in text, and the separate settled-update live region.

## Player mental model and learnability

- **Prerequisites:** animals eat less when hot, shade and cooling help, and heat can cost milk and pregnancies.
- **Likely misconception:** a hot day is one number and one response. The card separates the weather band from the herd's observed response with different source labels.
- **First success:** deploying shade and watching the band hold one level lower the next day with the relief value settled.
- **Teaching order:** band → intake → milk → shade → cooling → fertility → hazard, on a mild first heat day.
- **Safe practice:** Practice mode with a small herd, a previewed shelter cost and a cancelable action.

## Usability risks

- **Weather band read as the herd's condition** - prevention: two labelled rows with different sources; recovery: the herd detail reconciles them and the journal names each.
- **Heat-intake number disagrees with consumption** - prevention: one authoritative consumed row, other sources labelled estimates; recovery: a reconciliation row links to the herd record.
- **Shelter assumed permanent** - prevention: duration and daily cost in the confirmation; recovery: the card shows the expiry day and a renew action.
- **A truncated notice hides a hazard** - prevention: always "showing 3 of 5 — open all" with a one-click list; recovery: the full list is reachable from the card.
- **Trust risk — client thresholds and unitless numbers** - prevention: publish the band from the engine and show °C on the threshold (`animals-desk.tsx:1770,1777-1780`); recovery: the settled response shows the real outcome.
- **A shelter unit disabled with no reason** - prevention: keep it in the row named for the other herd (`entity-options.ts` pattern); recovery: reassign previews the loss.
- **Missing fertility share read as no impact** - prevention: "Heat impact unavailable" renders distinctly from zero; recovery: the base chance stays visible.

## Emotional experience and pacing

- **Before:** alert but not alarmed — a hot week is coming and there is time.
- **During:** protective focus, weighing a visible cost against a visible relief.
- **After:** relief when the herd holds, and an honest weight when a loss lands despite the effort.
- **Peak and ending:** the first heat wave survived with the herd intact is the peak; the recap saying what mitigation bought is the ending. Remove helplessness — never show a loss without the action that could have changed it.

## Juice and feedback moments

- **Thermal band crosses** (level 1): the chip steps to the named band with the threshold tick moving once; reduced motion: chip changes in place; sound: none.
- **Shade or cooling lands** (level 2): the relief value settles and the herd tile's heat badge fades one step; reduced motion: 150 ms highlight; sound: soft fan hum, opt-in.
- **Heat wave ends** (level 3, earned): the recap counts mitigated days and losses avoided once; reduced motion: static recap; sound: short warm chime, opt-in.
- **Hazard choice confirmed** (level 1): a quiet receipt line; reduced motion: unchanged; sound: none.

## Open questions

- Is a THI-style band clearer for students than a species-specific heat-load score?
- Should shelter relief be shown in degrees, index points, or only as "one band lower"?
- How many days of heat can the forecast show before uncertainty makes it noise rather than warning?
- Can a student read "weather only" as separate from herd status without a legend?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name or a herd id.
- [ ] Every expensive or irreversible action has a preview and a confirmation and ends in a receipt.
- [ ] The result is visible in the journal/inbox and the next-day settled update is separately labelled.
- [ ] The herd card separates the weather thermal band from the herd's observed heat response, with different sources.
- [ ] Heat-adjusted intake is visible before feeding and offered versus consumed reconciles on one row.
- [ ] Shade and cooling show relief, cost and duration before confirmation.
- [ ] Conception heat impact is attributed only where published; otherwise an unavailable state is shown.
- [ ] A heat hazard warns while at least one mitigation action is still available.
- [ ] The recap compares mitigated and unmitigated heat days with their cost.
- [ ] A unit assigned elsewhere is a disabled option naming the other herd, with a reassign loss preview.
- [ ] At 360 px the Animals desk has no horizontal overflow, controls are 44 px, axe is serious/critical clean, and focus returns to the band chip.
- [ ] A test names the behaviour: the offered and consumed figures reconcile, and a missing heat share never reads as zero.

## Core dependencies (out of scope)

- Daily maximum temperature, thermal bands, heat intake factors, shelter relief, fertility factors, condition drift and heat hazards are engine calibration; the UI displays them and never recomputes them.
- The nightly herd pass owns actual intake, milk, gain and conception; the UI previews and reports.
- Weather generation decides the heat days; the UI attributes them.
- Where the engine has no published heat figure for a path, the UI shows an honest unavailable state instead of an estimate.
