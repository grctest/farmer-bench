# Alfalfa (perennial forage) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-14-alfalfa.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - alfalfa can be planted, cut and sold through generic actions, but the four-cut calendar, cure forecast, moisture meter and hay-barn review the prompt centers on have no dashboard surface.

## What the prompt asks for

- Establish a perennial stand and run four cuttings (May, June, August, September) across multiple years with visible stand age.
- Make cut and bale decisions from an in-game cure-window forecast rather than guesswork.
- Protect hay quality with a moisture meter and plain-language bands, and chase US No.1 premiums.
- Treat the stand as an asset: pH, P/K, trafficability and age on the field card.
- Store hay in a barn with capacity, a lot table, grade and heat risk.
- Sell lots with a sale ticket that itemizes grade discounts.
- Replant after failure and preview the legume bonus when rotating out.
- Explain the agronomy: no nitrogen needed, wet-hay fire risk, next-crop gift.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Plant, cut/harvest, terminate alfalfa | yes | yes | partial | `plant_field`, `harvest_field`, `terminate_crop` in `src/_astro/src/game/action-catalog.ts:42-338` |
| Stand age, cuts remaining, forage stage | no | no | no | Observed at `src/farmbench/engine/observe-views.ts:1981-1996` but dropped by `src/_astro/src/game/view-model.ts:72-88` |
| Four-cut calendar and next-cut countdown | no | no | no | No cut-calendar component; `farm-board.tsx` draws only id/crop/acres |
| Cure-window forecast | partial | partial | no | `WeatherView.days` has seven days of rain/humidity (`src/_elysia/app/src/sessions/observation.ts:149-170`); Guided HUD shows today only (`farm-summary.tsx`), Manual `WeatherCard` shows the outlook |
| Moisture meter and wet-bale warning | no | partial | no | Moisture appears only in lot details or inbox text (`journal-panel.tsx`, `InboxCard`); no gauge or confirmation |
| Hay barn capacity and lot table | no | partial | no | Inventory is aggregated by product in `holdings-card.tsx`; no per-lot hay view or heat clock |
| Grade/discount sale ticket | no | partial | no | Settlement text lands in the inbox; no ticket component |
| Stand review and rotation bonus preview | no | no | no | No stand panel and no bonus chip on the following crop |
| Keyboard path through cut -> bale -> store -> sell | partial | partial | no | Dialogs are focus-trapped (`use-focus-trap`), but the steps are unconnected generic forms |

## Gaps

- `src/_astro/src/game/view-model.ts#fieldTiles` discards stand fields that `TurnContext.fields` already publishes; `selected-entity.tsx` therefore shows only "alfalfa · stage · acres".
- `src/_astro/src/components/game/action-dialog.tsx` renders a generic schema form: no cut-now-vs-wait comparison, expected tonnes, grade risk or rain warning.
- No moisture gauge or banded bale confirmation exists in `src/_astro`; the destructive wet-bale case is only a server error string in the journal.
- `holdings-card.tsx` aggregates all inventory by product and unit, so hay lots, moisture and storage days are indistinguishable.
- `shop-dialog.tsx` has no hay-barn or baler-contractor entry, and `src/_astro/src/game/suggestions.ts` never proposes a cut window.
- `farm-board.tsx` encodes crop by a color hash plus a text id; stand age, cuts remaining and trafficability are absent.

## Proposed UX

- **Alfalfa stand card** in `SelectedEntity` when an alfalfa field is selected: "Year 2 of 3" badge, cuts remaining, per-cut stage chips, pH and trafficability chips, next-cut countdown, and Cut / Bale / Review / Replant buttons.
- **Cut planner sheet**: predicted bloom date, five-day cure strip built from `WeatherView.days` with rain and humidity icons, and a two-column cut-today vs wait-two-days comparison (expected tonnes, grade risk, next-cut delay), plus machine, crew and a confirm.
- **Moisture meter** on the windrow lot: a gauge with the four bands as text, icon and pattern. Above 22% the primary button becomes "Bale anyway" behind a red confirmation naming spontaneous combustion and offering "Dry first".
- **Hay barn panel**: capacity bar and lot table (lot, tonnes, moisture, grade, days stored, heat risk) with "Check for heating" on suspicious lots.
- **Sale ticket** in the inbox: grade badge, tonnes, price, moisture discount, freight and net.
- **Stand review** at dormancy: cuts taken, average grade, keep-or-rotate recommendation and the +2% next-crop bonus.
- Primary flow: select field -> stand card -> Cut -> windrow lot appears -> cure strip -> Bale (moisture check) -> Store -> barn lot -> Sell -> ticket. Each step writes a journal line and can be queued in the plan tray.

## Data and server needs

- Extend the `TurnContext.fields` projection in `src/_elysia/app/src/sessions/observation.ts` with `standAgeYears`, `expectedCutsPerYear`, `standLifeYears`, `cutIndex` and `forageStage`, and type it as a `FieldView` in `src/_elysia/app/src/protocol.ts` instead of `unknown`.
- Add a `hayLots` projection (lot id, product, tonnes, unit, moisturePct, grade, storedDay, heatRisk) from `state.inventory`, or surface those keys through `EntityRecordView.detail` in `src/_elysia/app/src/sessions/records.ts`.
- Reuse `WeatherView.days` in the Guided HUD for the cure strip; no new route is needed because `GET /api/sessions/:sessionId` already returns the full context.
- `POST /api/sessions/:sessionId/preview` already returns `stateChanged`, `changedSections` and primitive details; add named alfalfa details (expected tonnes, grade risk, next-cut delay) to preview results so the planner can quote them.
- Keep seed redaction: the cure explanation must not leak the seed.

## Accessibility

- Keyboard: field map (Enter/Space) -> stand card -> cut planner dialog (focus trapped, Escape returns focus to the card) -> confirm; `useFocusTrap` already exists.
- Moisture bands use label, icon and hatch pattern, never color alone; numbers are tabular with units (t, ac, %, $/t).
- The cure strip has a text summary ("Day +1: 8 mm rain, 82% RH") for screen readers; `prefers-reduced-motion` removes weather animation and keeps the table.
- Cut, bale and sale results are announced through the existing journal/toast region; grade badges meet AA contrast.

## Acceptance criteria

- [ ] A student can cut, bale, store and sell a hay lot without reading JSON or a tool name.
- [ ] The cut planner shows a cure forecast and a cut-now-versus-wait comparison before commitment.
- [ ] Wet baling shows the combustion risk and requires an explicit confirmation.
- [ ] Every cut produces a windrow/lot plus a journal or inbox entry that can be inspected.
- [ ] Stand age and its effect on next season's cuts are visible on the field card.
- [ ] Grade discounts appear on the sale ticket, not only in the ledger.
- [ ] The rotation bonus is previewed when planning the following crop.
- [ ] The full loop is completable with a keyboard only.

## Core dependencies (out of scope)

- Per-cut GDD windows and stand-age decay must keep coming from the engine (`alfalfaStandAgeFactor`, `alfalfaForageStageForGdd`); the UI can only display them.
- Hay moisture, heating/combustion and rain-damage grading are engine mechanics.
- The rotation quality bonus is engine-side; the UI can only preview it once it is exposed.
- A distinct forage-cutter machine scope is a core guarantee, not a UI choice.
