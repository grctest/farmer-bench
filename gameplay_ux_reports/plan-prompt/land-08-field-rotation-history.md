# Field rotation history - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-08-field-rotation-history.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the engine keeps bounded field and zone crop history and applies rotation effects, but the dashboard shows none of it: there is no history strip, rotation chip, next-crop preview or harvest reconciliation.

## What the prompt asks for

- Four-season crop memory always visible on the field.
- Rotation penalty or credit shown before seed is booked.
- Honest history: missing years flagged, out-of-order entries explained, nothing silently skipped.
- Per-zone histories alongside field history.
- Durability: memory survives the year boundary and drops the oldest season at five.
- Teach why rotation is agronomy, not a menu preference.
- Guided Farm History strip, next-crop chip, harvest reconciliation and rotation-risk suggestion.
- Manual field-history panel, rotation-aware planner and repair-history explanation.
- AI two-cycle rotation replay showing penalty, legume credit and diversity bonus as separate events.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See last four crops on a field | no | no | no | Field tile shows only crop/stage/acres (`view-model.ts:72-88`); selected entity is one line (`selected-entity.tsx:13-42`) |
| Rotation chip / "3rd corn year" | no | no | no | Suggestions cover harvest, plant, feed, alerts and deadlines only (`suggestions.ts:24-113`) |
| Predict next-crop effect before planting | no | no | no | Generic plant form (`action-catalog.ts:43-52`); no rotation projection in the dialog (`action-dialog.tsx:104-175`) |
| Harvest reconciliation (removed/fixed N) | partial | partial | no | Harvest result appears as a code/message in the journal (`journal-panel.tsx:116-196`), not itemized nutrients |
| Per-zone history | no | no | no | Zone projection exists in the observation but is discarded (`view-model.ts:72-88`) |
| Diversity meter | no | no | no | No such surface |
| Repair/duplicate history warning | no | no | no | No history view at all |
| Compare two rotations | no | no | no | No planner or comparator |

## Gaps

- `field.fieldHistory` and per-zone history are persisted and validated server-side (`src/farmbench/engine/state/field-state.ts:141-144`, `invariants-extra.ts:1978-2035`) but never projected to the player.
- `check_rotation` is a pasture rest/fence/water tool (`src/farmbench/tools/registry/housing.ts:1138-1146`), not a crop-rotation planner; there is no rotation-specific action to lean on.
- The planting dialog cannot show the expected yield factor, nitrogen credit or diversity change before confirmation.
- Harvest summaries do not itemize nutrient removal or legume fixation; they arrive as text in the inbox/journal.
- No gap/repair language, no zone divergence callout, no two-cycle comparator.

## Proposed UX

- **History strip** on the field card: four season slots with crop icon, year label and effect badge (green "establishment bonus", amber "yield penalty, capped", grey "history gap - conservative estimate"). Each slot expands to planting/harvest detail and zone entries.
- **Next-crop preview** inside the plant action dialog: expected yield factor, N credit/debit, diversity change and one plain sentence, with a "legume alternative" button when a corn streak is detected.
- **Rotation chip** on the field tile and in the plan queue when a streak or gap is detected; clicking opens the history panel.
- **Harvest reconciliation card**: "Corn removed X lb N. Soybean fixed Y lb N. Soil pool changed by Z", each on its own line, linked to the ledger entry.
- **Diversity meter** with a text value and a small table of contributing crops.
- **Repair history dialog**: explains the conservative estimate for a missing/duplicate row and offers a non-blocking acknowledgement.
- Primary flow: notice chip -> open timeline -> compare next crops -> plant with preview -> harvest reconciliation -> next season adds a row and drops the oldest.

## Data and server needs

- Add `FieldHistoryView` (bounded four seasons, crop, year, planted/harvested, N removed/fixed, penalty/credit, zone rows, gap flags) to `TurnContext` in `observation.ts`; the raw field records already reach the client but the data is stripped by `view-model.ts`.
- Protocol: `FieldHistoryView`, `RotationPreviewView`, `DiversityView` in `protocol.ts`; route `GET /api/sessions/:id/fields/:fieldId/history`.
- `redactSeeds` removes every key containing "seed" (`observation.ts:22-36`), so variety/seed-lot columns in a history row will vanish; use crop id and a safe variety summary instead.
- Planting previews need the engine's rotation factor in `PreviewResult.details` (`protocol.ts:690-698`) so the dialog can show it before confirmation.

## Accessibility

- Timeline is keyboard-navigable; each row announces "Year N: corn, penalty applied".
- Effects use text and icon as well as color.
- Numbers are tabular with units (lb N/ac, %, bu/ac).
- The diversity gauge has a text value and a data table.
- Reduced motion keeps the timeline static.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A player can see the last four crops on a field without opening a report.
- [ ] The continuous-corn penalty and its legume release are explained before planting.
- [ ] A missing history year produces a gentle warning, not a crash or a silent skip.
- [ ] Per-zone history is visible without losing the field-level view.
- [ ] The same rotation can be run twice and the second cycle shows a consistent story.

## Core dependencies (out of scope)

- The rotation acceptance curve, nitrogen fixation, removal and diversity index are engine math.
- Field and zone history persistence, bounding to four seasons and the ordering invariant are server-side state.
- Weather and per-zone environmental effects come from the simulation; the UI attributes them, it does not compute them.
