# Zone commit - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/06-zone-commit-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Zone board publishes zones, weight share, strip rows and a committed stamp, but there is no zone sheet, no field-grade card, no multiplier breakdown and no spatial-health strip, and the commit itself is an engine settlement with no player receipt.

## What the prompt asks for

- See before committing: zone coverage and the current field multiplier are visible before a stamp.
- One zone, one fold: a completion folds exactly one zone into the field result.
- Idempotent stamps: repeating a completion is a no-op with a clear "already recorded" receipt.
- Complete coverage only: a zone cannot be committed until its coverage is fully applied.
- A composition the player can audit: the multiplier equals the documented composition of zone factors, openable row by row.
- Stewardship: spatial health changes once per committed zone, with before and after.
- A zone grid, a zone sheet with a coverage ring and commit verb, a grade card and a health strip.
- A commit preview, an in-sheet receipt, an already-recorded state and honest unavailable factors.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zone inventory with weight share | yes | yes | no | `field-desk.tsx:557-655`, table at `:799-855` |
| Committed stamp | partial | partial | no | A "committed" badge only, `field-desk.tsx:836-840` |
| Idempotency explained | partial | partial | no | One static note, `field-desk.tsx:966-970`; engine no-op at `scheduler/zone-commit.ts:75-77` |
| Zone coverage / completeness | partial | partial | no | Strip rows and cells only, `field-desk.tsx:811-825`; no coverage ring or completeness state |
| Field multiplier / grade card | no | no | no | No grade or multiplier surface in `field-desk.tsx` or `grid-telemetry.tsx` |
| Multiplier breakdown by zone | no | no | no | Engine composes factors privately, `scheduler/zone-commit.ts:43-50` |
| Spatial health before/after | no | no | no | No health strip; burn factors are engine-side, `spatial-nutrients-spray-health.ts:75-106` |
| Zone sheet with commit verb | no | no | no | Zone tools are read-only, `field-desk.tsx:657-658` |
| Commit preview and receipt | no | no | no | No zone-commit tool in `registry/scheduler.ts`; commit happens at `ZONE_COMPLETE`, `scheduler/zone-commit.ts:82-92` |
| Already-recorded receipt | no | no | no | Badge only; engine returns `committed: false`, `scheduler/zone-commit.ts:75-77` |
| Zone alerts with cause chain | partial | partial | no | `get_zone_alerts` button, `field-desk.tsx:1012-1027`; alert content built in `zone-observability.ts:473-568` |
| Zone quality at night close | yes | yes | no | `qDayByZone` per zone, `field-desk.tsx:842-851` |

Legend: yes = the surface exists and reads engine values; partial = the surface exists but omits a required fact or control; no = nothing player-facing exists.

## Gaps

- **No zone sheet.** The Zone board is a wide table (`field-desk.tsx:753-856`); selecting a zone opens nothing, so coverage, contribution and the commit state have no home.
- **No coverage ring or completeness gate.** The table shows strip rows and cells but not whether a zone is fully worked, and no rule states what "complete" means.
- **The stamp has no story.** The badge does not name the day, the crew or the machine, and there is no "Nothing changed" state when a stamp is replayed.
- **No field grade card and no breakdown.** The engine composes the proportional factor (`zoneFactor`, `scheduler/zone-commit.ts:43-50`) and applies D/E agronomy at commit (`crop-zone-commit.ts:768`), but no projection publishes the composed multiplier to the dashboard.
- **No spatial health surface.** Burn and nutrient thresholds are applied per cell and rolled up at night (`spatial-nutrients-spray-health.ts:117-140`, `:1209-1238`); the player sees nutrient quality but not a health strip or a per-commit delta.
- **No commit receipt.** `ZONE_COMPLETE` is emitted into the engine event stream (`scheduler/zone-commit.ts:82-92`) but the UI never renders it as a receipt with multiplier before and after.
- **Zone alerts are a button, not a briefing.** The cause chain and next step exist in `zone-observability.ts:544-568` but only appear after opening the generic tool.
- **Zero-row zones are explained, but only as a footer.** `field-desk.tsx:857-866` says a zero-row zone contributes nothing; it is not attached to the zone row it concerns.

## Proposed UX

- **Zone grid.** Keep the table but add a zone state cell: a small ring ("68% worked"), the words "in progress" / "complete" / "sealed", and the stamp day when sealed. Rows stay heaviest-weight first, as today.
- **Zone sheet.** Selecting a row opens a right-hand sheet: zone name and acres, weight share, worked share with a ring, strip rows and cells, settled quality or "not settled", nutrient quality with its burn caveat, the committed stamp, and the available zone reads.
- **Contribution block.** Only when the engine publishes it: "Field multiplier 1.20 -> 1.60 · health +2" with an "engine value" label and a source line. When unpublished: "This zone's multiplier contribution is not published. The commit will still be recorded." Never a made-up number.
- **Commit readback.** Because the engine commits at zone completion, the sheet shows the recorded outcome rather than inventing a verb: "Zone B was committed on day 40 by crew 2 with combine 1. Multiplier 1.2 -> 1.6, health +2. This zone is sealed." A repeat opens the same receipt with "Nothing changed."
- **Grade breakdown.** A disclosure on the field card: one row per zone with its factor or "not available", and a total row that must match the card; a mismatch reads "The total doesn't match the field grade - report this" with the zone ids.
- **Spatial health strip.** One line per field: condition, last change, and the zone that caused it. Only if the engine publishes a health value; otherwise "Spatial health: not published".
- **Empty and zero states.** "No zones worked yet. Finish a zone to see its contribution." and, for a neutral zone, an inline "too small for a cell - contributes nothing to the field mean".

## Data and server needs

- `committedZones` is already on `WorkOrderView` (`protocol.ts:4137`), and `qDayByZone`, `nutrientQByZone`, `strips`, `stripsReconcile` and `stripsUnavailable` are on the spatial field view (`protocol.ts:3660-3684`); the sheet can be built from these now.
- Add a bounded zone projection per field: zone id, acres, worked share, completeness flag, committed day, crew id, machine id and the applied factor.
- Add a composed field multiplier and its per-zone factors to the field observation, or state explicitly that it is not published; the UI must never recompute it (`scheduler/zone-commit.ts:43-50`).
- Add a spatial-health value and a per-commit delta to the field view, sourced from the same night-close roll-up that produces `qDayByZone`.
- Reuse the zone alert view (`zone-observability.ts:473-568`) so `ZONE_COMPLETE`, stress and health alerts appear in the sheet with their cause chain and enabling tool.
- Redaction: keep raw cell kernels and zone factor internals out of the player wire; send the bounded shares, the stamp and the composed values only.

## Accessibility

- Zone state is ring plus stamp plus text ("complete", "sealed"), never colour alone.
- The multiplier is written with its scale ("field multiplier x1.6") and tabular figures; health carries a sign and unit ("+2").
- The grid is keyboard-navigable by zone name, Enter opens the sheet, Escape closes it and returns focus to the same zone.
- The sheet traps focus and announces its receipt with `aria-live`; a sealed zone's button reads "Sealed" rather than being silently disabled.
- Reduced motion: the stamp appears without bouncing and the grade number settles instantly.
- Sound is opt-in: a stamp thud and a soft grade chime.
- At 360 px the sheet is full-width and its coverage, contribution and commit block stack with no horizontal overflow; each zone row is a 44 px target.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can be divided into zones and that coverage means worked area.
- **Likely misconception:** "Committing twice doubles the bonus." The sealed state and the "Nothing changed" receipt correct it.
- **First success:** finishing one fully worked zone and seeing the stamp plus the field grade move by exactly the previewed amount.
- **Teaching order:** zone ring -> coverage -> contribution -> commit receipt -> grade breakdown -> retry no-op.
- **Safe practice:** Practice mode; a commit is sealed, but the field can be replanned and a retry is free and harmless.

## Usability risks

- **A zone is committed twice** - prevention: the stamp is set once and the row reads "Sealed"; recovery: the receipt says nothing changed and the grade stays put.
- **A partial zone looks committable** - prevention: the completeness state is explicit with the remaining cells; recovery: finish the cells or cancel the zone.
- **Trust risk - the contribution is a UI estimate** - prevention: the preview uses engine factors and says so; recovery: an unpublished factor shows "zone will be recorded" with no number.
- **The field grade disagrees with its zones** - prevention: the breakdown total is compared with the card; recovery: a mismatch is reportable with the zone ids, never silently rounded.
- **A missing multiplier reads as zero** - prevention: "not available", never x0 or a blank; recovery: the card keeps its last settled value.

## Emotional experience and pacing

- **Before:** purposeful - the field is nearly done and the zones are nearly closed.
- **During:** satisfying completion as each ring closes and the stamp lands once.
- **After:** confidence when the grade equals the sum of the stamps and every row can be explained.
- **Peak and ending:** the peak is the final zone's stamp; the ending is the grade card fully explained. Remove the fear of "wasting" a commit.

## Juice and feedback moments

- **Zone completes** (level 2): the ring closes and the stamp presses in; reduced motion: static ring and stamp; sound: a solid stamp, opt-in.
- **Grade recomposes** (level 2): the multiplier ticks to its settled value and the matching breakdown row highlights; reduced motion: final value; sound: a short ascending chime, opt-in.
- **All zones sealed** (level 3): the field card earns a finished ribbon and the breakdown folds into one summary; reduced motion: static ribbon; sound: a warm field-complete motif, opt-in.

## Open questions

- Should the player see raw zone factors, or only the contribution and the composed total?
- Does spatial health need its own history, or is the per-commit delta enough?
- Should a committed zone ever be re-openable by a teacher, and if so with what audit trail?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A repeated commit of the same zone is a no-op with a clear receipt.
- [ ] A zone cannot be committed until its coverage is complete, and the incomplete state shows the remaining cells.
- [ ] The field multiplier, when published, equals the documented composition of zone factors and opens row by row.
- [ ] Spatial health, when published, changes once per committed zone with a before/after; otherwise it says "not published".
- [ ] Unavailable factors show an honest unavailable state, never a UI estimate.
- [ ] No raw zone id, tool name or JSON appears on a player surface; the zone is picked by name and its id lives in the details disclosure.
- [ ] The zone sheet ends in a receipt stage (stamp, deltas, "sealed") with a next action, not a toast after the dialog closes.
- [ ] A test names the idempotency behaviour: a second commit leaves the multiplier and health unchanged and shows "already recorded".

## Core dependencies (out of scope)

- The engine owns zone factors, composition and the idempotency stamp; the UI displays and never recomputes the multiplier.
- A player-facing commit verb needs an engine tool; today the commit is a settlement at `ZONE_COMPLETE`, so the UI can only report it.
- Spatial health effects of a commit are engine authority, and no health projection exists yet for the strip to report.
