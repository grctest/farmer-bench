# Root-crop frost cellar loss - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/62-root-crop-frost-cellar-loss-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported on the player surface, despite the server already publishing the data. The observation layer projects `rootLots`, `clampAlerts` and `rootHoldingAlerts` into `StorageDeskView` (`src/_elysia/app/src/sessions/observation.ts:1062-1145`; `src/_elysia/app/src/protocol.ts:1608-1612,1633-1660`), with keys for `clampDays`, `clampHoldDays`, `frostProtected` and `storageLossPct` (`:1068-1073`). `storageGuidance()` explains the 4-10 °C root band, frost/chilling injury and how to cure potatoes and sugar beet in clamps (`src/_astro/src/game/lot-quality.ts:844-890`), and `StorageHints` reads a `clampCondition` fact (`src/_astro/src/components/game/storage-desk.tsx:264,291`). But a grep of `src/_astro/src` finds **no rendering of `rootLots`, `clampAlerts` or `rootHoldingAlerts`** — the Storage desk shows generic lots, structures, a "Clamp" fact line and storage hints, not a root cellar. There is no frost-night alert with a forecast band, no exposure percentage per lot, no cover/heat dialog (the `manage_storage` schema does list `Protect a clamp`, `src/_astro/src/game/action-fields.ts:195`), no persisted regrade with cause, no sale ticket attributing the downgrade, and no honest counterfactual. The engine codes `ROOT_FROST_EXPOSURE`, `INVALID_CLAMP_HOLD_DAYS` and `NON_ROOT_CROP` exist (`src/_astro/src/game/language.ts:679-680,765-766,886-887`), so the mechanics are modelled — this is a client wiring gap, not an engine gap.

## What the prompt asks for

- A root-cellar card with each lot's temperature, clamp/store condition, quantity, grade and frost threshold before a cold night.
- Loss percentage derived from night minimum and protection, as an estimate before and a settled value after.
- A clamp cover or heated store that changes the persisted condition and measurably avoids loss.
- A single night writer that applies loss once and regrades the lot — never a bare notice with unchanged tonnes.
- A sale ticket pricing the lower grade at every outlet, and a season comparison of protected vs exposed lots.
- An honest statement when the engine cannot run the protected counterfactual.
- Cover dialog with lot picker (crop, tonnes, grade, temperature), cover-type select and bounded cover count; heat dialog with a °C target bounded to a safe floor/ceiling and defaulted to the frost-safe setting.
- In-dialog protection receipt with cost and expected exposure after, kept until dismissed.
- Grade history with each regrade and its cause; empty state and plain copy for clamp, regrade and exposure.
- Work orders with crew and a deadline before the cold night; an honest "crew unavailable" state.
- Accessibility: °C with band, tonnes/grades/money tabular, frost badge and grade chips as icon + text, 360 px two-line lot rows, 44 px Protect, axe clean.

## Current UX support

Legend: yes = dedicated labelled surface; partial = reachable through a generic card, form or log; no = absent from the current client.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Root lots with temp, condition, tonnes, grade | no | no | no | Server projects `rootLots` (`observation.ts:1101-1106,1142`), but no client component reads it. |
| Frost threshold per lot | no | no | no | `src/_astro/src/game/lot-quality.ts:844-890` states a 4-10 °C band in guidance copy, not on a lot row. |
| Frost-night alert with band and exposure | no | no | no | `weather-strip.tsx:173-186` has seeded day bands; no frost alert for the cellar. |
| Loss estimate vs settled loss | no | no | no | `storageLossPct` is a projected key (`observation.ts:1071`); no loss line is rendered. |
| Cover / heat protection control | partial | partial | no | `manage_storage` offers `protect_clamp` (`src/_astro/src/game/action-fields.ts:185-198`), but no curated action, cover-type select or °C target stepper. |
| Persisted condition change after protection | no | no | no | No `clampCondition` mutation surface; `storage-desk.tsx:291` only prints a fact. |
| Regrade with cause in lot history | no | no | no | No grade-history view in the client; `language.ts:886-887` names the outcome only. |
| Sale ticket at settled grade | partial | partial | partial | Generic sale estimate carries grade and dockage (`src/_astro/src/game/sale-estimate.ts:32-97`), not a root regrade attribution. |
| Protected-vs-exposed comparison | no | no | no | `src/_astro/src/game/season-recap.ts:810-816` has no cellar panel. |
| Clamp overrun / holding alerts | no | no | no | Server publishes `clampAlerts` and `rootHoldingAlerts` (`observation.ts:1107-1115,1143-1144`); no UI renders them. |
| Named lot picker with tonnes and grade | no | partial | partial | `storage-desk.tsx` prints `lotId` in `font-mono` (`:190,527,848`); `entity-options.ts:171` could build a named picker but is unused here. |
| Unpublished values honest | partial | partial | partial | `NotPublished` exists (`src/_astro/src/components/common/game-ui.tsx:209-219`) and storage hints say "threshold unavailable (not published)" (`storage-desk.tsx:304-306`), but no root exposure uses it. |
| 360 px / 44 px / axe | partial | n/a | n/a | `src/_astro/src/components/ui/button.tsx:21-31` gives h-6 to h-9 controls, below 44 px. |

## Gaps

- **Published root data is not wired to any view.** `observation.ts:1101-1144` and `protocol.ts:1608-1612` carry root lots and clamp alerts; no component in `src/_astro/src/components/game` reads them. Every prompt requirement downstream of "read the cellar" is blocked by this wiring gap.
- **No frost-night alert or exposure estimate.** The weather strip offers seeded bands with "Today only - the engine publishes no future-day verdict" (`src/_astro/src/components/game/weather-strip.tsx:163-186`), and no per-lot exposure percentage is projected to the desk.
- **No protection dialog.** `protect_clamp` is a schema option (`action-fields.ts:195`) with no cover-type select, cover-count stepper or bounded °C target; no cost or expected-loss-avoided preview exists.
- **No regrade record or applied-once note.** `language.ts:886-887` names frost exposure but the client has no lot grade history or settled loss line.
- **No honest counterfactual.** No comparison between protected and exposed lots is published, so the UI must say so rather than invent one (`season-recap.ts:810-816`).
- **Raw ids on the storage desk.** Lot and structure ids are printed (`storage-desk.tsx:190,527,848,916,937`) rather than named pickers.
- **Missing temperature read has no state.** `NotPublished` is available (`game-ui.tsx:209-219`) but not used for an unread root lot, which could otherwise look warm and safe.
- **No work orders or crew deadline.** `work-orders-desk.tsx:222-248` has no cellar-protection rows.

## Proposed UX

- **Wire a Root cellar card into the Storage desk — no new desk.** Consume the already-published `rootLots`, `clampAlerts` and `rootHoldingAlerts` (`observation.ts:1101-1144`). Each row: `Potatoes 42 t, grade B, 3 °C, clamp: open`, a frost badge when the night band is below the threshold, quantity, grade and protection state as icon + text. Use `storageGuidance()` (`lot-quality.ts:844-890`) for the plain 4-10 °C band explanation.
- **Frost-night alert.** `Tonight -6 °C (-9 to -3)` from the forecast band, with each exposed lot and an estimated loss percentage labelled estimate + the band's timestamp. If no band is published, show `NotPublished` with the reason (`game-ui.tsx:209-219`), never a single false precise low.
- **Protection dialog.** Reuse the action dialog (`src/_astro/src/components/game/action-dialog.tsx:115,477-524`) with a lot picker (crop, tonnes, current grade, temperature) and either a cover-type select + bounded cover count or a target-temperature input bounded to the store's safe floor/ceiling and defaulted to the frost-safe setting. Review shows tonnage and grade at risk, estimated loss avoided and cost side by side; Confirm changes the persisted condition and keeps a receipt — lot, protection bought, cost, expected exposure after as an estimate — with `Protect another lot` (`action-dialog.tsx:1043-1129`).
- **Morning lot and grade history.** Replace the estimate with settled tonnes and grade, with one applied-once loss line and a history entry "12 Nov: regraded A to B after -6 °C night, clamp open". If crew were unavailable, the alert says the lot was exposed rather than pretending it was covered.
- **Sale and season comparison.** Add regrade attribution to the sale ticket; if the engine has not run a protected counterfactual, the season panel says "protected counterfactual not published" rather than showing a made-up saving (`season-recap.ts:810-816`).
- **Work orders and empty state.** Cover/heat become work orders with crew and a pre-night deadline (`work-orders-desk.tsx:222-248`); empty state: "No root lots in storage. Harvest potatoes or beets to fill the cellar."

## Data and server needs

- The projection already exists — simply route `StorageDeskView.rootLots`, `clampAlerts` and `rootHoldingAlerts` (`protocol.ts:1608-1612,1642-1660`) into the Storage desk component; no new engine field is needed for the basic cellar view.
- Publish `exposurePct` as an estimate with the forecast band and `basis`, `lossAppliedOnce` with date/cause, `gradeHistory` entries and `protectionCostCents` via `src/_elysia/app/src/sessions/preview-details.ts:20-64`; keep seed redaction (`:8,30`).
- Publish a protected counterfactual only if the engine actually computes one; otherwise mark it unavailable (`NotPublished`).
- Give the protection form a cover-type list, safe temperature floor/ceiling and recommended frost-safe default from the server so the client does not hard-code them.
- Use named lot options from `src/_astro/src/game/entity-options.ts:171` so ids stop printing (`storage-desk.tsx:848`).

## Accessibility

- Keyboard path: Storage desk → lot row → protection dialog → Confirm → morning lot → grade history; focus a lot row and restore to it on close (`action-dialog.tsx:282-285`).
- Temperatures in °C with a band; tonnes, grades and money use tabular figures; frost badges and grade chips pair icon with text and their names match visible words.
- Reduced motion: loss line appears settled and the badge clears without shivering; animation is gated by `prefers-reduced-motion` (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: lot rows wrap to two lines with no horizontal overflow and Protect is a 44 px target — current buttons are h-6/h-9 (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean with the protection dialog open; an unread lot's exposure shows "unavailable", never 0%.
- Plain copy: add Clamp, Regrade and Exposure to the glossary; none is defined today (`src/_astro/src/game/glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** harvested crops can still spoil; cold can damage them.
- **Likely misconception:** once harvested, the crop is safe. The cellar card and frost alert show storage is a living risk.
- **First success:** covering a clamp before a cold night and seeing the lot keep its grade.
- **Teaching order:** cellar readout → threshold → exposure → protection → regrade → sale ticket.
- **Safe practice:** Practice mode with a guaranteed cold night and a free cover.
- **Withholding:** the exposure formula appears only after the first loss, as a range-with-threshold explainer.

## Usability risks

- **Store assumed safe because indoor** - prevention: lot temperature and exposure every cold night; recovery: alert. Currently no alert exists.
- **Protection assumed complete** - prevention: "reduces exposure" with a residual estimate; recovery: morning lot.
- **Regrade blamed on the market** - prevention: grade history names the frost night; recovery: sale ticket attribution. No history exists now.
- **Loss read as double-counted** - prevention: one applied-once line and history; recovery: lot record.
- **Heat disabled with no visible reason** - prevention: keep Heat listed as disabled with "no power to this store" and a generator link; recovery: journaled refusal.
- **Cold-night loss read as settled during the day** - prevention: label its percentage an estimate with the band; recovery: morning lot replaces it with settled tonnes and grade.
- **Unread lot treated as warm** - prevention: "temperature not read" and exposure unavailable; recovery: protection dialog refuses to price an unestimable loss.

## Emotional experience and pacing

- **Before:** watchful — the cellar is a second harvest to protect.
- **During:** a cold-night scramble to cover or heat with a clear deadline; the dialog stays level 1.
- **After:** relief when lots hold, or a fair, quiet loss when they do not.
- **Peak and ending:** the peak is the morning lot readout; the ending is the sale ticket. Remove panic — no alarm, just a deadline and two verbs.
- No strobing or shivering animation on frost events; a static chip is enough (`src/_astro/src/game/juice.ts:7-16`).

## Juice and feedback moments

- **Frost alert for the cellar** (level 1): badge appears on lot rows with the band; reduced motion: static; sound: none.
- **Morning lot settles** (level 2): quantity and grade settle in row order with the loss line; reduced motion: all at once; sound: none.
- **Protection holds** (level 3, earned): lot keeps grade and badge clears with a single soft fade; reduced motion: final state; sound: quiet cellar-door thud, opt-in.
- **Sale ticket** (level 2): net counts to its value, skippable, ending on the settled number.

## Open questions

- Is the loss best felt as tonnes, as grade, or as money on the lot card?
- Should the threshold be a temperature or a "risk tonight" word for a student?
- How much should a heated store cost before the choice is interesting?
- Is a season comparison meaningful when no protected counterfactual is published (`season-recap.ts:810-816`)?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The cellar card shows each lot's temperature, condition, quantity and grade before a cold night.
- [ ] The frost night shows a band and an estimated loss per lot.
- [ ] Protection changes the persisted condition and reduces the settled loss.
- [ ] The night applies the loss once and regrades the lot with cause, not a notice alone.
- [ ] The regraded lot prices at the lower grade on the sale ticket.
- [ ] A missing counterfactual is stated honestly; a missing temperature shows unavailable, not zero.
- [ ] The protection dialog uses a lot picker and cover-type select; heat target is bounded in °C and defaulted to frost-safe.
- [ ] The estimate is distinct from the morning settled tonnes and grade; the receipt stays after Confirm.
- [ ] At 360 px lot rows do not overflow, Protect is 44 px and axe is serious/critical clean.
- [ ] A test names the behaviour: covering a clamp changes the persisted condition and settled loss is lower than the unprotected estimate.

## Core dependencies (out of scope)

- Frost exposure loss, the cellar condition multiplier and regrading are engine computation; the UI displays them and never recomputes them.
- Whether the Night tick applies the loss and regrades the lot is engine behaviour; the UI reports the settled lot.
- Market pricing by grade is a market system; the UI shows the ticket it settles.
- Night minimum temperatures come from the weather engine; the UI always shows the band, never a false precise low.
- The cover/heat control does not exist as a curated action today; exposing `protect_clamp` with a cost and bounded target may need a tool-contract change, which is out of scope.
