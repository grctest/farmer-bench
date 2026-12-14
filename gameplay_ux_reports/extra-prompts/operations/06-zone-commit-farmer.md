# Zone-commit - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/06-zone-commit-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - zone completion is announced as an alert and `get_zone_detail` can read one zone, and the engine folds each zone exactly once with an idempotent stamp, but there is no zone grid, zone sheet, commit verb, grade breakdown or spatial-health strip in the player surface.

## What the prompt asks for

- A Field detail with a zone grid: each zone carries a completeness ring and a stamp icon once committed.
- A Zone sheet showing coverage, completeness and expected contribution ("+0.4 field multiplier, health +2") with a commit verb and its state.
- A commit preview with before/after multiplier and health, labeled as engine values with their source.
- A receipt after commit: "Zone B committed on day 40 - multiplier 1.2 -> 1.6, health +2. This zone is now sealed."
- A grade breakdown listing each zone's factor and a total row that matches the field card.
- A spatial-health strip showing condition, treatment and the zone's recorded effect, with before/after.
- A retry path: committing the same zone again is a no-op with an "already recorded" receipt and no second multiplier bump.
- Refusal of incomplete coverage ("68% worked - 12 cells left"), of unknown zones, and an honest "not available" for factors the engine cannot publish.
- Night-committed zones reported as "committed at night" with the pass name, moving the grade the same single step.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zone grid with ring and stamp | no | no | no | `FarmBoard` renders fields as an acres treemap colored by crop (`farm-board.tsx:216-299`, `map-layout.ts:103`); no zone component exists (only search placeholders mention zones, `field-desk.tsx:305`) |
| Zone sheet with coverage and contribution | no | partial | partial | `get_zone_detail` is a paginated specialist read (`registry/observability.ts:1226-1300`); zone progress fractions are computed in `zone-observability.ts:125-234` |
| Commit verb with preview | no | no | no | Zone commits fire automatically inside the scheduler as progress crosses a boundary (`scheduler/index.ts:1126-1145`); no tool or UI offers a commit |
| Receipt with multiplier and health delta | no | no | no | Only a `ZONE_COMPLETE` alert message exists (`zone-observability.ts:544-570`), shown in the journal alerts tab (`journal-panel.tsx:55-58`) |
| Grade breakdown matching the card | no | no | no | No field-multiplier breakdown is rendered anywhere in `src/_astro/src/components/game/` |
| Spatial health strip | no | no | no | No component reads zone health; `crop-zone-commit.ts:677-760` applies it engine-side only |
| Idempotent retry receipt | no | no | no | The engine returns the identical state for a re-commit (`scheduler/zone-commit.ts:78-82`) but no UI shows "already recorded" |
| Incomplete-coverage refusal | no | no | no | The engine throws `cannot commit incomplete zone` (`scheduler/zone-commit.ts:73-76`); no player-facing copy |
| Zone-scoped work actions | partial | partial | partial | `start_work_order` accepts `zoneId`/`zones[]` (`registry/field-work.ts:222-281`) but the guided dialog shows generic inputs |
| Honest unavailable factor | no | no | no | No surface states "zone will be recorded" without a number |

Legend: yes = a player-facing surface exists; partial = only raw data or a specialist tool; no = nothing in the UI.

## Gaps

- There is no zone UI in `src/_astro/src/components/game/`. The field surface is a record browser (`field-desk.tsx:300-360`) plus the treemap; neither shows zone coverage, rings or stamps.
- The commit is fully automatic, so the player never sees a "before" and "after": `applyZoneCompletion` applies the proportional field effect and the commit bit in one engine step (`scheduler/zone-commit.ts:71-108`), and `applyZoneDECommit` applies the D/E agronomy (`crop-zone-commit.ts:747+`).
- The composition rule - `factor^(zoneAcres/orderAcres)` normalized by covered acres - is engine truth (`scheduler/zone-commit.ts:52-55,110-140`) and has no player-readable breakdown.
- `get_zone_detail` returns soil/stand/prescription/progress but is not in the chore catalog; a student must open "More tools" and know the name.
- The `ZONE_COMPLETE` alert carries a cause chain and an enabling tool (`zone-observability.ts:544-570`), yet the journal renders it as one message line among many, not as a stamp on the zone.
- Nothing distinguishes a sealed zone from a worked-but-uncommitted zone; `committedZones` is in `WorkOrderState` (`scheduler/work-orders.ts:440-441`) and is never read by the client.
- The spatial-health effect of a commit is invisible, so a health change arrives with no attribution.

## Proposed UX

- **Zone grid (inside Field detail, one panel):** the field drawn as its zone plan, each zone a cell with its name, acres, a coverage ring and a stamp glyph when sealed. A summary row above: "Field F-12 · 4 zones · 2 sealed · multiplier x1.6".
- **Zone sheet (drawer from a zone cell):** zone name and acres, "Coverage 100% (24 of 24 cells)", "Expected: multiplier x1.25, health +2" labeled "engine zone factor", and one primary verb - "Commit zone" - disabled with the reason when incomplete ("68% worked - 12 cells left").
- **Commit preview:** a two-column before/after - "Multiplier 1.20 -> 1.50", "Spatial health 72 -> 74" - each row tagged with its source ("engine zone factor", "engine health effect") and a "Nothing has changed yet" line.
- **Receipt:** "Zone B committed on day 40 - multiplier 1.20 -> 1.50, health +2. This zone is now sealed." with the order id and crew that finished it.
- **Sealed state:** the cell shows the stamp, the day, and a button reading "Sealed"; pressing it returns "Zone B was already committed on day 40. Nothing changed."
- **Grade card (field header):** "Field multiplier x1.60" with a disclosure listing each zone's factor and the total row; the total is the engine's number, never a local sum.
- **Spatial health strip:** condition and treatment per zone plus "last commit: +2 on day 40" - one line, expandable.
- Primary flow: open a field -> see the zone grid with rings -> open a zone -> read coverage and expected contribution -> commit after the preview -> read the receipt and watch the multiplier recompose -> retry once to see the no-op.
- **Empty states:** "No zones worked yet. Finish a zone to see its contribution." and "This field has no zone plan - the whole field is worked as one."

## Data and server needs

- Project `zones[]`, `zoneProgress`, `committedZones`, `doneAcres` from `WorkOrderState` (`scheduler/work-orders.ts:422-441`, published partly at `observe.ts:1671-1675`) into the field/order views.
- Publish per-zone factors and the composed field multiplier with their source label; if the engine does not publish a factor, send an explicit `unavailable` marker so the sheet can say "zone will be recorded" with no number.
- Publish the spatial-health before/after per commit (condition, treatment, delta) - the engine already mutates them in `applyZoneDECommit`; the wire needs the pair.
- Add a zone commit log (order id, zone id, day, crew, machine, factor, health delta, committed-at-night pass name) to the inbox or `yesterday` activity, so the receipt survives a reload.
- Promote `get_zone_detail` into the guided catalog, or project its rows into the field desk so the student never types a tool name.
- Keep the UI read-only over `committedZones`: the idempotency stamp is engine state and must not be inferred from a button press.

## Accessibility

- Zone state is ring plus stamp plus text ("worked 68%", "sealed"), never color alone.
- The multiplier is shown with scale and tabular figures ("x1.60"); health uses "72 -> 74" with units where they exist.
- The zone grid is keyboard-navigable by zone name with announced position ("zone 2 of 4"); the sheet traps focus and Escape closes it.
- Reduced motion: the stamp appears without bouncing and the grade number settles instantly; the receipt is static text.
- Sound is opt-in: a stamp thud and a soft grade chime.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can be divided into zones and that coverage means worked area.
- **Likely misconception:** "Committing twice doubles the bonus." The sealed button and the unchanged-grade receipt correct it immediately.
- **First success:** committing one fully worked zone and watching the grade move by exactly the previewed amount.
- **Teaching order:** zone ring -> coverage -> contribution preview -> commit receipt -> grade breakdown -> retry no-op.
- **Safe practice:** Practice mode; a commit is sealed but the field can be replanned, and retries are free.

## Usability risks

- **A zone is committed twice** - prevention: the stamp is set once and the button becomes "Sealed"; recovery: the receipt says nothing changed and the grade stays put.
- **A partial zone is committed** - prevention: the verb is disabled with the remaining-cell count; recovery: finish the cells or cancel the zone scope.
- **The field grade disagrees with its zones** - prevention: the breakdown total is shown beside the card value; recovery: a mismatch is reportable with the zone ids, never silently rounded.
- **Trust risk - the contribution is a UI estimate** - prevention: the preview uses engine zone factors and says so; recovery: an unpublished factor shows "zone will be recorded" with no number.

## Emotional experience and pacing

- **Before:** purposeful - the field is nearly done.
- **During:** satisfying completion as each ring closes.
- **After:** confidence when the grade equals the sum of the stamps.
- **Peak and ending:** the peak is the final zone's stamp; the ending is the field grade card fully explained. Remove the fear of "wasting" a commit.

## Juice and feedback moments

- **Zone completed** (level 2): the ring closes and the stamp presses in; reduced motion: static ring and stamp; sound: a solid stamp, opt-in.
- **Field grade recomposes** (level 2): the multiplier ticks to its settled value and the breakdown row highlights; reduced motion: final value; sound: a short ascending chime, opt-in.
- **All zones sealed** (level 3): the field card earns a finished ribbon and the breakdown folds into one summary; reduced motion: static ribbon; sound: a warm field-complete motif, opt-in.

## Open questions

- Should the player see raw zone factors, or only the contribution preview and total?
- Does spatial health need its own history, or is the per-commit delta enough?
- Should a committed zone ever be re-openable by a teacher?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A repeated commit of the same zone is a no-op with a clear receipt.
- [ ] A zone cannot be committed until its coverage is complete.
- [ ] The field multiplier equals the documented composition of zone factors and can be opened row by row.
- [ ] Spatial health changes once per committed zone, with a before/after shown.
- [ ] Unavailable factors show an honest unavailable state, never a UI estimate.

## Core dependencies (out of scope)

- The engine owns zone factors, composition and the idempotency stamp (`scheduler/zone-commit.ts`, `crop-zone-commit.ts`); the UI displays and never recomputes the multiplier.
- Spatial health effects of a commit are engine authority; the strip reports them.
- Coverage completeness is determined by the scheduler's coverage encoding (`spatial/coverage.ts`), not by the map drawing.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - There is no zone UI in `src/_astro/src/components/game/`. The field surface is a record browser (`field-desk.tsx:300-360`) plus the treemap; neither shows zone coverage, rings or stamps.
  - The commit is fully automatic, so the player never sees a "before" and "after": `applyZoneCompletion` applies the proportional field effect and the commit bit in one engine step (`scheduler/zone-commit.ts:71-108`), and `applyZoneDECommit` applies the D/E agronomy (`crop-zone-commit.ts:747+`).
  - The composition rule - `factor^(zoneAcres/orderAcres)` normalized by covered acres - is engine truth (`scheduler/zone-commit.ts:52-55,110-140`) and has no player-readable breakdown.
  - `get_zone_detail` returns soil/stand/prescription/progress but is not in the chore catalog; a student must open "More tools" and know the name.
  - The `ZONE_COMPLETE` alert carries a cause chain and an enabling tool (`zone-observability.ts:544-570`), yet the journal renders it as one message line among many, not as a stamp on the zone.
  - Nothing distinguishes a sealed zone from a worked-but-uncommitted zone; `committedZones` is in `WorkOrderState` (`scheduler/work-orders.ts:440-441`) and is never read by the client.
  - The spatial-health effect of a commit is invisible, so a health change arrives with no attribution.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
