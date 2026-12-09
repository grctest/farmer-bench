# Corn-to-soybean rotation seam - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-18-corn-soybean-rotation-seam.md` against the current FarmBench dashboard.

## Verdict

**Not supported** - the crop history exists in field state, but no dashboard surface shows the last four crops, the continuous-corn penalty, its soybean release, or the nitrogen hand-off as a story a student can read.

## What the prompt asks for

- Show each field's crop history in order and what it carries forward.
- Show the continuous-corn penalty and its release when soybean intervenes.
- Show the soybean establishment bonus after corn and the legume nitrogen credit at harvest.
- Preview the rotation effect in the planting confirmation, never after harvest.
- Itemize nutrient removal and fixation in the harvest summary and ledger.
- Prove the hand-off is durable: the same rotation run twice gives a consistent story.
- Warn gently about a missing history year and explain the conservative treatment.
- Allow keyboard navigation of the timeline and planner.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| View last four crops on a field | no | no | no | `FieldState.fieldHistory` is stored (`src/farmbench/engine/field-history.ts`) but not projected into `TurnContext.fields` |
| Rotation chip / penalty / bonus | no | no | no | No rotation view in `src/_astro`; `check_rotation` is a pasture tool, not crop rotation |
| Next-crop preview before planting | partial | partial | no | `action-dialog.tsx` and `PreviewResults` show changed sections, not a named yield factor or N credit |
| Harvest nutrient reconciliation | no | partial | no | Tool-result text in the inbox (`journal-panel.tsx#InboxTab`) |
| Two-cycle comparator | no | no | no | No component and no stored per-cycle summary |
| History-gap warning | no | no | no | No history surface at all |
| Keyboard timeline navigation | no | no | no | No timeline exists |

## Gaps

- `src/_astro/src/game/view-model.ts#fieldTiles` projects only crop, stage and acres; history, prior crop and rotation pressure never reach `farm-board.tsx` or `selected-entity.tsx`.
- There is no rotation chip or tooltip in the planner; `action-catalog.ts#plant` is a plain planting form.
- The harvest result is an inbox string; there is no reconciliation card ("Corn removed X lb N. Soybean fixed Y lb N. Soil pool changed by Z").
- No two-cycle comparator exists, and nothing stores or compares the second cycle's outcome.
- A missing history year cannot be flagged because no history is displayed.
- `check_rotation` in `src/farmbench/tools/registry/housing.ts:1138` may be mistaken for crop rotation; it is a paddock-rest check and needs disambiguation in the UI copy.

## Proposed UX

- **Rotation story card** on the selected field: a horizontal four-year timeline (corn, soybean, corn, ...) with year labels; each row expands to show what it carried (penalty, bonus, N credit).
- **Rotation chip** on the card and in the plant dialog: green "Soybean after corn: establishment bonus", amber "Corn after corn: 5/10/15% yield penalty", with a tooltip explaining the cap.
- **Next-crop preview** inside the planting confirmation: expected yield factor, nitrogen credit or debit, and one plain sentence.
- **Harvest reconciliation card** in the inbox: removal, fixation and net soil-pool change, with a ledger link.
- **Two-cycle comparator**: a small chart of the same rotation run twice with the second cycle's outcome.
- **History-gap banner**: "We are missing 2027; the effect is estimated conservatively", with a repair explanation that never blocks play.
- Primary flow: select field -> history timeline -> choose next crop -> chip and preview in the dialog -> plant -> harvest -> reconciliation card -> timeline gains a row -> comparator after the first full cycle.

## Data and server needs

- Project `fieldHistory` (bounded to four seasons by `withFieldHistory`) into `TurnContext.fields` in `src/_elysia/app/src/sessions/observation.ts`, or add a `rotation` section to `TurnContext`; add `FieldHistoryView` to `src/_elysia/app/src/protocol.ts`.
- Expose the rotation acceptance result (`accepted`, `yearsSince`, `requiredIntervalYears`, `consecutiveYears`, reasons) from `field-history.ts` so the chip and preview are truthful rather than inferred in the client.
- Return itemized nutrient removal/fixation in the harvest tool result and surface it through `InboxEntryView.details` (`manager.ts#primitiveDetails`) or a dedicated protocol field.
- Reuse `POST /api/sessions/:sessionId/preview` for the planting preview; no new route is strictly required.
- Keep seed redaction; the rotation story must not expose the seed.

## Accessibility

- The timeline is keyboard-navigable and each row is announced as "Year N: corn, penalty applied".
- Effects use text and icon as well as color; numbers are tabular with units (lb N/ac, %, bu/ac).
- Reduced motion keeps the timeline static.
- Focus order: field map -> history card -> planner -> preview -> confirm.

## Acceptance criteria

- [ ] A player can see the last four crops on a field without opening a report.
- [ ] The continuous-corn penalty and its soybean release are explained in plain language before planting.
- [ ] The legume nitrogen credit appears in the harvest summary and the ledger.
- [ ] A missing history year produces a gentle warning, not a crash or a silent skip.
- [ ] The same rotation can be run twice and the second cycle shows a consistent story.
- [ ] Keyboard-only navigation reaches the history and the planner.

## Core dependencies (out of scope)

- Field history persistence beyond the current four-season window and the rotation acceptance/bonus are server-side state.
- The continuous-corn penalty curve must reach harvest yield for the UI to be truthful.
- Legume nitrogen fixation and corn removal settlement must be exposable as itemized values.
