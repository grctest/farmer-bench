# Zone commit - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/06-zone-commit-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Zone board is a real, current surface that reads committed bits, per-zone settled quality, nutrient quality and strip geometry from the observation, and it explains idempotency in plain words (`src/_astro/src/components/game/field-desk.tsx:835-841`, `:964-989`). What is missing is the entire commit interaction: there is no zone sheet, no coverage ring or completeness gate, no field grade card or multiplier breakdown, no commit verb or receipt, and no spatial-health before/after strip. The engine commits a zone when its pass settles and stamps `committedZones` idempotently (`src/farmbench/engine/scheduler/work-orders.ts:1380-1390`); the dashboard can only report that stamp.

## What the prompt asks for

- See zone coverage and the current field multiplier before a stamp.
- One completed zone folds exactly once into the field result.
- Repeating a completion is a no-op with an "already recorded" receipt.
- A zone cannot be committed until coverage is fully applied.
- The field multiplier equals the documented composition of zone factors, openable row by row.
- Spatial health changes once per committed zone, with before and after.
- A zone grid, a zone sheet with a coverage ring and a commit verb, a field grade card and a health strip.
- A commit preview, an in-sheet receipt, an already-recorded state and honest unavailable factors.
- A refused or partial commit stays visible in the journal with state unchanged.
- Crew and machine attribution on the stamp, including night-pass commits.
- No raw zone id, tool name or JSON on the player surface; ids live only in a details disclosure.
- Keyboard zone navigation, tabular figures and 44 px targets at 360 px.

## Current UX support

Legend: yes = the surface exists and reads engine values; partial = the surface exists but omits a required fact or control; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zone inventory with acres and weight share | yes | yes | no | `field-desk.tsx:511-558`, table `:753-856`; `water-plan.ts:767` |
| Committed stamp on the zone row | partial | partial | no | "committed" badge only, `field-desk.tsx:835-841` |
| Idempotency explained in plain words | partial | partial | no | Static footer, `field-desk.tsx:964-970`; engine no-op `scheduler/work-orders.ts:1387` |
| Coverage / completeness ring | no | no | no | Strip rows and cells only (`field-desk.tsx:820-826`); no completeness value |
| Zone sheet with commit verb | no | no | no | Zone tools are read-only, `field-desk.tsx:659-658`, `:1013-1027` |
| Commit preview and receipt | no | no | no | No zone-commit tool; stamp arrives at settlement, `scheduler/zone-commit.ts:82-92` |
| Already-recorded receipt | no | no | no | Badge only; no "nothing changed" state, `field-desk.tsx:837-841` |
| Field grade card / composed multiplier | no | no | no | No multiplier projection in `protocol.ts:4120-4173` |
| Multiplier breakdown by zone | no | no | no | Engine composes factors privately, `engine/crop-zones.ts:507-529` |
| Spatial health strip with before/after | no | no | no | Nutrient quality is shown, but no health delta, `field-desk.tsx:848-851` |
| Settled per-zone quality | yes | yes | no | `qDayByZone` join, `field-desk.tsx:558-627`; `protocol.ts:4136` |
| Nutrient/burn quality caveat | yes | yes | no | Honest burn explanation, `field-desk.tsx:987-989` |
| Strip rows, cells and headland reconciliation | yes | yes | no | `field-desk.tsx:685-720`, `:858-984` |
| Zone alerts with a cause chain | partial | partial | no | `get_zone_alerts` button, `field-desk.tsx:1013-1027` |
| Burn-threshold note for half-field passes | partial | partial | no | `field-desk.tsx:992-1012` |

## Gaps

- **No zone sheet and no commit verb.** Selecting a zone row opens nothing (`field-desk.tsx:753-856`); the only zone actions are read tools (`field-desk.tsx:659`, `:1013-1027`). Coverage, contribution and the commit state have no home.
- **No coverage ring or completeness gate.** The table publishes strip rows, strip cells and a range (`field-desk.tsx:820-826`), but never whether a zone is fully worked or what "complete" means, so a partial commit cannot be prevented or explained.
- **The stamp has no story.** The badge says only "committed" (`field-desk.tsx:837-841`); it does not name the day, crew, machine or the "Nothing changed" replay state.
- **No field grade card or breakdown.** The engine composes a zone factor (`engine/crop-zones.ts:507-529`) and applies it at commit (`scheduler/zone-commit.ts:34`, `:118-190`), but no composed multiplier is published in `SpatialFieldView` (`protocol.ts:4120-4173`). The UI cannot show what it does not receive.
- **No spatial-health surface.** `nutrientQByZone` is shown with a burn caveat (`field-desk.tsx:848-851`, `:987-989`), but there is no condition value and no per-commit delta; the strip the prompt asks for has no data seam.
- **No commit receipt.** `ZONE_COMPLETE` is emitted into the engine stream (`scheduler/zone-commit.ts:82-92`); nothing renders it as a receiving card with multiplier before/after and health delta.
- **Ids are bare on the player surface.** Zone ids appear in monospace throughout the board and the zero-row footer (`field-desk.tsx:861-862`, `:905-920`), which conflicts with the "pick by name" criterion.
- **Explanations are footers, not attached states.** Idempotency, zero-acre neutrality and quality timing are written under the table (`field-desk.tsx:958-989`) rather than on the zone row they qualify.

## Proposed UX

- **Zone grid, upgraded in place.** Keep the existing acre-weighted table (`field-desk.tsx:753-856`) but add a leading state cell: a small ring with the worked percentage, the words "in progress / complete / sealed", and the stamp day when sealed. Use the zone's label where the observation publishes one; keep the id only in a details disclosure.
- **Zone sheet.** Clicking a row opens a right-hand sheet: zone name and acres, weight share, worked share with a ring, strip rows and cells, settled quality or "not settled", nutrient quality with its existing burn caveat, the stamp and the available read tools. It ends in a receipt stage, not a toast.
- **Contribution block, only when published.** If a composed factor arrives on the field view: "Field multiplier x1.20 -> x1.60 · health +2", labelled "engine value" with its source line. If not: "This zone's multiplier contribution is not published. The commit will still be recorded." Never a client-side guess.
- **Commit readback.** The engine commits at pass settlement, so the honest verb is a readback: "Zone B was committed on day 40 by crew 2 with combine 1. Multiplier x1.2 -> x1.6, health +2. This zone is sealed." A repeat opens the same card with "Nothing changed." A sealed zone's button reads "Sealed" with the day beside it, never a silent disable.
- **Grade breakdown.** A disclosure on the field card: one row per zone with its factor or "not available" and a total row that must equal the card. A mismatch reads "The total doesn't match the field grade - report this" with the zone ids kept in the details disclosure.
- **Health strip.** One line per field: condition, last change and the zone that caused it. Where the engine publishes no health value, say "Spatial health: not published" rather than drawing a value.
- **Empty and partial states.** "No zones worked yet. Finish a zone to see its contribution." For a partial zone: "68% worked - 12 cells left; not sealed" with the remaining cells highlighted. For a neutral zone: the existing "too small for a cell - contributes nothing to the field mean" copy, attached to the row.
- **Reuse existing blocks.** The Zone board, grid telemetry, journal, action dialog (receipt stage), farm map and the read tools already in `field-desk.tsx`; no new desk is required. A new commit verb would need an engine tool (see out of scope).

## Data and server needs

- `committedZones` is already on `WorkOrderView` (`protocol.ts:4656`) and `qDayByZone`, `nutrientQByZone`, `strips`, `stripsReconcile`, `stripsUnavailable` and `burn` are on `SpatialFieldView` (`protocol.ts:4135-4166`); the sheet can be assembled from these today.
- Add a bounded per-zone projection: zone label, acres, worked share, a completeness flag, commit day, crew id, machine id and the applied factor. The engine's `zoneFactor` (`scheduler/zone-commit.ts:34`) is the authority; the UI must not recompute it.
- Add a composed field multiplier and its per-zone factor list to the field observation, or state explicitly in the protocol that it is not published. This is the seam the grade breakdown needs.
- Add a spatial-health value and a per-commit delta from the same night-close roll-up that produces `qDayByZone` (`engine/spatial/grid-tick.ts:1507`).
- Reuse `zone-observability` so `ZONE_COMPLETE`, stress and health alerts appear in the sheet with cause chain and enabling tool.
- Redaction: keep raw cell kernels and factor internals off the player wire; publish bounded shares, the stamp and composed values only.

## Accessibility

- Zone state is ring plus stamp plus text ("complete", "sealed"), never colour alone.
- The multiplier carries its scale ("field multiplier x1.6") and tabular figures; health carries a sign and unit ("+2").
- Arrows move between zone rows, Enter opens the sheet, Escape closes it and returns focus to the same row; the sheet traps focus and announces the receipt with `aria-live`.
- A sealed zone's control reads "Sealed" with its day rather than being silently disabled; a partial zone's disabled state names the remaining cells.
- Reduced motion: the stamp appears without bounce and the grade number settles instantly. Sound is opt-in: a stamp thud and a soft grade chime.
- At 360 px the sheet is full-width, coverage/contribution/commit stack with no horizontal overflow, and each zone row is a 44 px target. Axe must report no serious/critical violations with the sheet open.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can be divided into zones and that coverage means worked area.
- **Likely misconception:** "Committing twice doubles the bonus." The sealed state and the "Nothing changed" receipt correct it; today only a static footer says this (`field-desk.tsx:969-970`).
- **First success:** committing one fully worked zone and watching the grade move by exactly the previewed amount. Not currently reachable from the dashboard.
- **Teaching order:** zone ring -> coverage -> contribution preview -> commit receipt -> grade breakdown -> retry no-op.
- **Safe practice:** Practice mode; a sealed commit can be replanned and retries are free.

## Usability risks

- **A zone is committed twice** - prevention: the stamp is set once and the row reads "Sealed"; recovery: the receipt says nothing changed and the grade stays put.
- **A partial zone looks committable** - prevention: an explicit completeness state with the remaining-cell count; recovery: finish the cells or cancel the zone.
- **Trust risk - the contribution is a UI estimate** - prevention: the preview uses engine factors and says so; recovery: an unpublished factor shows "zone will be recorded" with no number.
- **The field grade disagrees with its zones** - prevention: the breakdown total is compared with the card; recovery: a mismatch is reportable with the zone ids, never silently rounded.
- **A missing multiplier reads as zero** - prevention: "not available", never x0 or a blank; the card keeps its last settled value; recovery: the breakdown names the zone without a factor.
- **Sealed looks disabled for no reason** - prevention: the button reads "Sealed" with the stamp day; recovery: opening it still offers the already-recorded receipt.

## Emotional experience and pacing

- **Before:** purposeful - the field is nearly done and the rings are nearly closed.
- **During:** satisfying completion as each ring closes and the stamp lands once.
- **After:** confidence when the grade equals the sum of the stamps and each row can be explained.
- **Peak and ending:** the peak is the final zone's stamp; the ending is the grade card fully explained. Remove the fear of "wasting" a commit.
- The current board supports the *after* feeling only weakly: it shows a badge and a settled percentage, with no moment of completion.

## Juice and feedback moments

- **Zone completes** (level 2): the ring closes and the stamp presses in; reduced motion: static ring and stamp; sound: a solid stamp, opt-in.
- **Grade recomposes** (level 2): the multiplier ticks to its settled value and the matching breakdown row highlights; reduced motion: final value; sound: a short ascending chime, opt-in.
- **All zones sealed** (level 3): the field card earns a finished ribbon and the breakdown folds into one summary; reduced motion: static ribbon; sound: a warm field-complete motif, opt-in.
- Decision surfaces (the commit preview) stay at level 1; the "numbers are sacred" rule applies to the multiplier and health deltas.

## Open questions

- Should students see raw zone factors, or only the contribution preview and the composed total?
- Does spatial health need its own history, or is the per-commit delta enough?
- Should a committed zone ever be re-opened by a teacher, and with what audit trail?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A repeated commit of the same zone is a no-op with a clear receipt.
- [ ] A zone cannot be committed until its coverage is complete, and the incomplete state shows the remaining cells.
- [ ] The field multiplier, when published, equals the documented composition of zone factors and opens row by row.
- [ ] Spatial health, when published, changes once per committed zone with before/after; otherwise it says "not published".
- [ ] Unavailable factors show an honest unavailable state, never a UI estimate.
- [ ] No raw zone id, tool name or JSON appears on a player surface; the zone is picked by name and its id lives in the details disclosure.
- [ ] The zone sheet ends in a receipt stage (stamp, deltas, "sealed") with a next action, not a toast after the dialog closes.
- [ ] A test names the idempotency behaviour: a second commit leaves the multiplier and health unchanged and shows "already recorded".
- [ ] At 360 px the sheet has no horizontal overflow, targets are 44 px, and axe reports no serious/critical violations.

## Core dependencies (out of scope)

- Zone factors, their composition and the idempotency stamp are engine-owned (`scheduler/zone-commit.ts:34`, `scheduler/work-orders.ts:1387`); the UI displays and never recomputes them.
- A player-facing commit verb does not exist today: committing is a settlement at `ZONE_COMPLETE`, so the UI can only report it. Adding a commit tool is an engine change.
- Coverage completeness is determined by the scheduler's coverage encoding, not by the map drawing or the strip table.
- Spatial-health effects of a commit are engine authority, and no health projection currently exists for a strip to report.
