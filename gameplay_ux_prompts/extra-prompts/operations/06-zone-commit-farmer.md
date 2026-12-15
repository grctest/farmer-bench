# Zone-commit farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/operations/06-zone-commit-farmer.md`. Focus: finishing a field one patch at a time, with every zone counting exactly once toward the field's grade.

## Player fantasy

You walk a field patch by patch. Each zone you finish gets stamped once, and the field's overall grade moves by exactly that zone's contribution. Committing the same patch twice changes nothing - the stamp is a record, not a tap you can keep pressing.

## Goals

- **See before committing:** zone coverage and the current field multiplier are visible before a stamp.
- **One zone, one fold:** a completion folds exactly one zone into the field result.
- **Idempotent stamps:** repeating a completion is a no-op with a clear "already recorded" receipt.
- **Complete coverage only:** a zone cannot be committed until its coverage is fully applied.
- **Composition you can audit:** the field multiplier equals the documented composition of all zone factors, and the player can open that breakdown.
- **Stewardship:** spatial health changes once per committed zone, and the player sees the before and after.
- **Learning:** the student learns that a field grade is a sum of finished patches, not a lucky roll.

## Where it appears

- **Guided Farm:** the Field detail with a zone grid, the Zone sheet with a coverage ring and the "Commit zone" verb, the Field grade card with the multiplier breakdown, and the Spatial health strip.
- **Manual:** the zone-commit tool form with zone id and coverage summary - brief.
- **AI cockpit:** the zone commit log with the factor applied, the idempotency stamp and the field multiplier before and after - brief.

## Core loop

1. **Notice** the zone grid: which zones are worked, which are complete, and the field grade.
2. **Choose** a zone and inspect its coverage and expected contribution.
3. **Confirm** the commit in the zone sheet after a preview of the multiplier and health change.
4. **See** the receipt: one zone stamped, the field grade recomposed, and the health delta.
5. **Plan** the next zone, or open the breakdown to understand why the grade moved as it did.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Select a zone | Field detail | Zone | Zone sheet with coverage and contribution |
| Inspect coverage | Zone sheet | - | Worked cells, percentage and completeness |
| Commit a zone | Zone sheet > Commit | Confirmation | One fold into the field result, one stamp |
| Retry a commit | Stamped zone > Commit again | - | No-op with "already recorded" receipt |
| Open the grade breakdown | Field grade card | - | Each zone's factor and the composed total |
| Open spatial health | Health strip | Zone | Condition, treatment and the zone's recorded effect |

- The zone is chosen from the field's own zone list (name plus worked percentage), never typed as an id; the commit button states its state ("Commit zone B" / "Sealed") instead of being silently disabled.

## Screens and panels

- **Zone grid:** a field map divided into zones, each with a completeness ring and a stamp icon when committed.
- **Zone sheet:** zone name, coverage, expected contribution ("+0.4 field multiplier, health +2"), and the commit button with its state.
- **Commit preview:** before and after values for the multiplier and health, labeled as engine values with their source.
- **Receipt:** "Zone B committed on day 40 - multiplier 1.2 -> 1.6, health +2. This zone is now sealed."
- **Grade breakdown:** a list of zones with factors and a total row; the total matches the card.
- **Already-recorded state:** the stamp, the day and "Nothing changed."
- **Empty state:** "No zones worked yet. Finish a zone to see its contribution."

## Feedback and consequences

- **Before commitment:** the preview shows the exact delta and warns when coverage is incomplete ("68% worked - 12 cells left").
- **After commitment:** the receipt, the recomposed grade and the health strip update together.
- **Retry:** "Zone B was already committed on day 40. Nothing changed." with no second multiplier bump.
- **Never hide:** a refused commit, a partial coverage state, or a factor the engine cannot publish - "not available" rather than a made-up contribution.
- **In-dialog receipt:** the zone sheet ends in the receipt itself - the stamp, multiplier before and after, health delta and "This zone is now sealed" - with "Next zone" and "Done" rather than closing on the button.
- **Deal visible before commitment:** the preview block sits above the commit button and shows multiplier before -> after, health before -> after and the remaining cells, each labeled as an engine value.

## Progression and unlocks

- **New player:** one zone, its coverage ring and a single commit verb.
- **First field:** the grade breakdown appears after two zones are committed.
- **Mid game:** the health strip and the already-recorded receipt.
- **Later:** auditing a field's grade zone by zone becomes a deliberate strategy.

## Failure and recovery

- "This zone is only 68% worked. Finish it or cancel the zone." -> the remaining cells are highlighted.
- "This zone was already committed on day 40 - nothing has changed." -> the stamp and receipt are shown.
- "The field grade doesn't match its zones. This is a record issue - your field is unchanged." -> a report action keeps the zone ids.
- "That zone isn't part of this field." -> the field map is shown again.
- Every refusal leaves the multiplier and health unchanged and stays in the journal.

## Workers and automation

A zone is worked by a crew, and its stamp names the crew and the machine that finished it. Committing returns the crew hours once. If a night pass commits a zone, the receipt says "committed at night" with the pass name, and the field grade moves the same single step as a manual commit.

## Accessibility and comfort

- Zone state is ring plus stamp plus text ("complete", "sealed"), never color alone.
- The multiplier is shown with its unit or scale ("field multiplier x1.6") and tabular figures.
- The zone grid is keyboard-navigable by zone name, and the sheet traps focus with Escape to close.
- Reduced motion: the stamp appears without bouncing; the grade number settles instantly.
- Sound is opt-in: a stamp thud and a soft grade chime.
- Keyboard alone closes the loop: arrows move between zones on the grid, Enter opens the sheet, Escape closes it and returns focus to the same zone, and the commit is one Enter away.
- At 360 px the zone sheet is a full-width sheet whose coverage, contribution and commit button stack with no horizontal overflow; the grid stays zone-per-row and each zone target is 44 px.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can be divided into zones and that coverage means worked area.
- **Likely misconception:** "Committing twice doubles the bonus." The retry receipt and the unchanged grade correct it.
- **First success:** committing one fully worked zone and watching the grade move by exactly the previewed amount.
- **Teaching order:** zone ring -> coverage -> contribution preview -> commit receipt -> grade breakdown -> retry no-op.
- **Safe practice:** Practice mode; a commit is sealed but the field can be replanned, and retries are free.

## Usability risks

- **A zone is committed twice** - prevention: the stamp is set once and the button becomes "Sealed"; recovery: the receipt says nothing changed and the grade stays put.
- **A partial zone is committed** - prevention: the commit is disabled with the remaining-cell count; recovery: finish the cells or cancel the zone.
- **The field grade disagrees with its zones** - prevention: the breakdown total is compared to the card; recovery: a mismatch is reportable, not silently rounded.
- **Trust risk - the contribution is a UI estimate** - prevention: the preview uses engine zone factors and says so; recovery: if the engine does not publish a factor, the sheet shows "zone will be recorded" with no number.
- **An already-sealed zone looks disabled for no reason** - prevention: the button reads "Sealed" with the stamp day beside it; recovery: opening it still offers the already-recorded receipt.
- **A missing multiplier reads as zero** - prevention: an unpublished factor shows "not available", never x0 or a blank, and the grade card keeps its last settled value; recovery: the breakdown names the zone without a factor.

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
- [ ] No raw zone id, tool name or JSON appears on a player surface; the zone is picked by name and its id lives only in the details disclosure.
- [ ] The multiplier and health deltas are shown with units ("field multiplier x1.6", "health +2") and a before/after, and the commit button is never disabled without a visible reason.
- [ ] The zone sheet ends in a receipt stage (stamp, deltas, "sealed") with a next action, not a toast after the dialog closes.
- [ ] A test names the idempotency behaviour: a second commit of the same zone leaves the multiplier and health unchanged and shows "already recorded".

## Core dependencies (out of scope)

- The engine owns zone factors, composition and the idempotency stamp; the UI displays and never recomputes the multiplier.
- Spatial health effects of a commit are engine authority; the strip reports them.
- Coverage completeness is determined by the scheduler's coverage encoding, not by the map drawing.
