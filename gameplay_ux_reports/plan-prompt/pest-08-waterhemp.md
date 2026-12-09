# Waterhemp - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-08-waterhemp.md` against the current FarmBench dashboard.

## Verdict

Partially supported - scouting returns a cost-ordered weed ladder and resistance read, and spraying exists as a generic chore, but the weed map, seedbank chart, tool ladder table, resistance panel and plant-back dialog are missing, and the seedbank is redacted from the turn context.

## What the prompt asks for

- Make weed pressure visible in the field and in the seedbank trend.
- Let the player choose a tool from a published ladder (herbicide, cultivation, mechanical) with honest cost and 85% efficacy.
- Make resistance a first-class, visible consequence of repeated same-mode choices.
- Warn about carryover/plant-back restrictions before committing to next season's crop.
- Make waterhemp competition cost up to 30% of yield on corn, early corn and soybean.
- Keep the 250 degree-day band advisory, not a guarantee.
- Provide a weed map, seedbank chart, tool ladder table, resistance panel, plant-back dialog and treatment preview.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Waterhemp chip and weed map | no | no | no | Field tiles show crop/stage/acres only (`view-model.ts:72-88`); `farm-board.tsx:93-159` has no patch intensity |
| Scout for weeds | yes | yes | no | `Scout a field` chore (`action-catalog.ts:82-90`); `scout_field` in Manual |
| Tool ladder with cost/efficacy/resistance | no | partial | no | `scout_field` returns `weedLadder` rows with cost, labour and chemical flag, but as nested data visible only in the Inbox raw JSON (`manager.ts:243-258`) |
| Cultivation / mechanical option | partial | yes | no | Guided catalog has tillage and work-order chores (`action-catalog.ts:53-62`, `156-164`); any tool is reachable in Manual |
| Resistance panel | no | no | no | `resistance` and `resistanceVisiblePressure` are primitives in scout output, at best Inbox details |
| Seedbank trend | no | no | no | `weedSeedbank` is stripped from `TurnContext.observation` by `redactSeeds` (`observation.ts:22-36`); no chart exists |
| Plant-back warning/refusal | no | partial | no | The engine enforces carryover on planting; the player only sees an error message after submitting a plant form |
| Treatment preview with carryover | partial | partial | no | Generic dry-run (`preview-results.tsx`) shows changed sections and primitive details, not resistance or plant-back |
| 250 degree-day advisory | no | no | no | Engine advisory exists but is not rendered |
| Yield-loss attribution and sale | partial | partial | no | Summaries (`protocol.ts:681-688`); aggregated lots (`holdings-card.tsx`); generic sale |
| Pest encyclopedia and field history | no | no | no | Records is a flat id directory (`records-dialog.tsx:20-30`) |

## Gaps

- No weed map or patch intensity; the spatial story of escapes is lost.
- The seedbank is deliberately stripped from the observation (`redactSeeds` drops any key containing "seed"), so no seedbank trend can be shown without a new safe projection.
- The tool ladder exists in the scout payload but is unreadable in practice: nested rows never reach structured UI.
- No resistance panel or history, no plant-back dialog, no treatment preview with carryover.
- No harvest attribution for weed competition and no encyclopedia entry.

## Proposed UX

- **Weed map** on the field card: a grid with patch intensity and a legend (light / moderate / heavy) using pattern + text, not colour alone.
- **Seedbank chart** (multi-year line) with "this season's deposits" and "removed by control", fed by a safe `weedSeedbankIndex` projection rather than the raw seedbank.
- **Tool ladder table**: tool, mode, $/acre, efficacy, resistance effect, plant-back restriction and notes, with a "Use this tool" button that opens the existing spray/work-order form prefilled.
- **Resistance panel**: mode history, resistance level and a plain sentence about what it reduces.
- **Plant-back dialog**: before planting, "This herbicide can restrict next season's crop", with allowed crops and the wait period; the refusal names a valid alternative.
- **Treatment preview**: cost × acres, expected pressure drop, resistance delta and carryover warning.
- Primary flow: scout → weed chip → ladder → choose tool → preview → apply → see pressure and seedbank delta → harvest yield loss → plan next crop with the plant-back warning.

## Data and server needs

- A safe `FieldWeedView`: pressure, stage, patches (zone intensities), resistance, mode history, ladder rows and plant-back restrictions. Do not expose the raw seedbank; expose a derived index/trend if the design wants it.
- A deliberate seedbank projection: `redactSeeds` currently removes `weedSeedbank` (`observation.ts:22-36`); either add a non-seed-named summary key to the observation or serve it from a dedicated route with an explicit decision.
- Protocol: `WeedLadderRowView`, `ResistanceView`, `PlantBackView`, `SeedbankTrendView`; structured preview sections (`protocol.ts:690-697`).
- Routes: `GET /api/sessions/:id/fields/:fieldId/weeds`, `GET /api/sessions/:id/fields/:fieldId/seedbank`, `GET /api/sessions/:id/plant-back?cropId=...`.
- Records skips `market`/`climate`/`evidence` (`records.ts:15-29`), so weed history comes from field scouting state.

## Accessibility

- Keyboard path through map, ladder and confirm.
- Patch intensity uses pattern + text; charts have text summaries and reduced motion.
- Units are $/acre, %, seeds or index, days and acres; the plant-back dialog reads as a clear allowed/blocked list.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can scout waterhemp, pick a tool and understand the cost without the raw payload.
- [ ] The ladder shows efficacy (85%), resistance effect and plant-back restriction.
- [ ] Resistance visibly rises with repeated same-mode use and reduces control.
- [ ] Seedbank trend responds to control choices.
- [ ] Plant-back is refused with a specific, recoverable message.
- [ ] Yield loss up to 30% reaches the harvested lot and sale.
- [ ] The advisory band is never money.
- [ ] The AI cockpit explains the tool choice and the resistance bet.

## Core dependencies (out of scope)

- Weed species charge economics, tool ladder contents and efficacy values.
- Seedbank and resistance models, carryover plant-back windows.
- The 250-degree-day band (advisory-only today), threshold and settlement wiring.
