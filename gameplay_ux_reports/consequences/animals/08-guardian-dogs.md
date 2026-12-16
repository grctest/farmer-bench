# Guardian dogs - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/08-guardian-dogs.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a guardian-dog herd gets a Protection tab with the predation band, protection share and recovery steps, a species-chore card for the walk, yard repair and yard water, and the herd page correctly withholds every sale verb, but the yard state, walk freshness, guardian assignment, predator controls and bite liability have no guided card, and `manage_predation` is Manual-only.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/animals/08-guardian-dogs.e2e.ts` · 14 expected · 1 unexpected · 0 flaky · 245 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| A dog with a stale walk provides zero cover and the UI says so | gap holds | gap: GD-04/GD-06 - walk freshness is never projected: the player sees the aggregate protection share without the walk stamp or days of cover, one GUARDIAN_WALK_STALE code hides the yard/water prerequisites, and a walk pays no credit unless the dog already has its own predation seam [assertion: Error: expect(locator).toBeVisible() failed] |
| A bad yard fails closed and penalizes welfare | gap holds | gap: GD-01 (High) - yardSiting (secured, sheltered, water) is stored on the herd but not published, so a persistently unsecured yard is invisible; a range-housed dog with no structure is permanently unprotectable and only the chore that failed shows [assertion: Error: expect(locator).toBeVisible() failed] |
| An unfit or dead dog cannot be assigned | gap holds | gap: GD-03 and GD-06 - there is no assignment picker at all: assign_guardian lives only in the Manual manage_predation form, even that carries no fitness metadata, and dead guardian ids consume the assignment cap with no unlink tool [assertion: Error: expect(locator).toBeVisible() failed] |
| The dog has no saleable product and every sale attempt is refused | gap holds | gap: GD-05 and Gate 8 (partial) - the no-sale claim is a static note on the guardian Protection tab, which the opening flock does not even offer; a working dog can still be sold through the generic live-head outlet and no sale attempt teaches it with a refusal receipt and a dispose path [assertion: Error: expect(locator).toBeVisible() failed] |
| Predation losses reach the protected herds and their sale value | gap holds | gap: GD-07 and Gate 4 (pass to protected herds and disease/liability; neighbour spread documented as a gap) - predation risk is not projected per protected herd in the desk and the Protection panel is not in the sheep or opening tab set [assertion: Error: expect(locator).toBeVisible() failed] |
| A bite liability posts once and survives reassignment | gap holds | gap: GD-02 - bite liability is only a journal notice: the readout and the Night poster use different triggers, and no card shows the amount, the incident or that it persists through reassignment [assertion: Error: expect(locator).toBeVisible() failed] |
| A replacement does not restore a dead dog's protection for free | gap holds | gap: no replacement flow exists, so the protection reset and its cost cannot be shown [assertion: Error: expect(locator).toBeVisible() failed] |
| The walk receipt shows the freshness and the herd cover; a sale attempt is refused in… | gap holds | gap: the generic chore receipt carries no walk freshness and no cover per herd [assertion: Error: expect(locator).toBeVisible() failed] |
| The assignment picker disables unfit or stale-walk dogs with the reason visible, and… | gap holds | gap: no assign-guardian action exists in the Guided catalog, so there is no dog picker with fitness reasons and no cover-before/after preview [assertion: Error: expect(locator).toBeVisible() failed] |
| Feed and water are bounded, unit-labelled and defaulted to the reserve gap | gap holds | gap: the feed form has no bounded kg or L inputs and no reserve-gap default - only the herd target is offered [assertion: Error: expect(locator).toBeVisible() failed] |
| The dog page at 360 px has no horizontal overflow and 44 px action targets | UNEXPECTED FAIL | Error: expect(received).toBe(expected) // Object.is equality · Expected: "WORKING_DOG_LIMIT_EXCEEDED" · Received: "TOOL_FAILED" · 242 \| ]); (artifact: ux_playwright/.campaign/artifacts/chunk-003/consequences-animals-08-gu-cdae3-w-and-44-px-action-targets-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-003/consequences-animals-08-gu-cdae3-w-and-44-px-action-targets-/error-context.md) |
| Axe reports no serious/critical violations with the assignment and liability dialogs… | gap holds | gap: the surface has serious axe violations (color-contrast) and there is no assign-guardian card and no liability card to open [assertion: Error: no serious or critical axe violations] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The dog page at 360 px has no horizontal overflow and 44 px action targets` fails before its gap marker: Error: expect(received).toBe(expected) // Object.is equality · Expected: "WORKING_DOG_LIMIT_EXCEEDED" · Received: "TOOL_FAILED" · 242 | ]);.



### Notes

- Buying 6 beef head through the turn API is refused with `TOOL_FAILED` -> `VALIDATION_ERROR` -> `INVARIANT_VIOLATION: farm state embeds 6 catalog object reference(s)`; reproduced on a fresh server with no browser.
- The 360 px test expects `WORKING_DOG_LIMIT_EXCEEDED` but receives `TOOL_FAILED`; the same mismatch appears on the feedlot, layer, broiler, sheep, swine and guardian-dog specs, so the cap refusal is not reachable behind the invariant.
<!-- test-run-evidence:end -->

## What the prompt asks for

- See the baseline: dog ids, head, health, care ages, last walk stamp, yard siting, assigned protected herds, predator controls, owner fatigue and mortality debt.
- Name the trigger: a skipped walk, feed, water or vet care, an unsecured yard, an unfit dog assigned, the working cap exceeded, a dog's death, or rising predators.
- Feel the first effect: health, welfare, care age, walk stamp, yard state, assignment, predation risk and liability change visibly.
- Watch it compound: fatigue, health decline, walk-freshness decay, lost deterrence and predation debt accrue under clear bounds.
- See it spread: every protected herd, other livestock, neighbours, carcass disposal, shared workers, owner availability and liabilities.
- Find it after the year boundary: health, yard, stale walks, assignments, predation history and debt.
- Act on the first warning: cause, severity, affected ids, deadline and the enabling action before the flock is lost.
- Recover at a real cost: feed, water, vet, walk, repair or water the yard, reassign, set predator controls, dispose, replace - once and bounded.
- Face the truth that there is no product: a working dog cannot be sold and any attempt is refused with a plain reason.
- Reconcile: disposal and replacement cash, liabilities and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dog header: head, health, care ages, last walk, yard, assigned herds | partial | partial | no | `SpeciesHeader` `animals-desk.tsx:678`; guardian facts `herd-plan.ts:1889-1903`; no walk stamp or yard state |
| Yard card: secured, sheltered, watered as three checks with fixes | partial | partial | no | Yard chores exist `species-husbandry.ts:221-236`; `yardSiting` is persisted `herd-state.ts:242` and never projected; chore results only |
| Walk card: last walk, freshness, cover, protected herds | partial | partial | no | Walk chore `species-husbandry.ts:213-219`; freshness math `species-husbandry.ts:590-620`; only the aggregate `predationProtectionPct` is shown |
| Predation card: risk by herd, guardian cover, controls, carcasses | partial | yes | no | `ProtectionPanel` `animals-desk.tsx:1331-1377`; `manage_predation` exists as a tool but not in the guided catalog |
| Assign guardian: dog picker with fitness reasons, herd picker | no | yes | no | `manage_predation action=assign_guardian` `predation.ts:32-72`; validation `predation.ts:301-340`; no guided action |
| Liability card: bite risk, posted liability, the incident | partial | partial | no | Liability posts as a notice `species-husbandry.ts:1405-1436`; bounded amount `wellbeing-system.ts:198-280`; only `NoticesTab` shows it `journal-panel.tsx:654-729` |
| Sale refusal: no product outlet, plain reason | yes | partial | no | `speciesSellable` hides sale verbs `herd-plan.ts:1157-1159`; note `herd-plan.ts:1127-1129` rendered `animals-desk.tsx:1368-1373` |
| Recovery chores are priced and receipted | partial | yes | no | `perform_species_chore` `action-catalog.ts:1023-1031`; costs `species-husbandry.ts:213-236` |
| First warning: cause, severity, ids, deadline, action | partial | partial | partial | `HerdAlert` `herd-plan.ts:701-728`; `SpeciesChores` `animals-desk.tsx:1579-1653`; Needs-you board `farm-desk.tsx:40-160` |
| Year-boundary persistence visible | no | no | no | No frontend reads prior-year walks, yard or predation history |
| Reconcile disposal and replacement once | partial | partial | no | Shared `SettlementTicket` in `action-dialog.tsx`; no guardian card |

## Gaps

- `yardSiting` (secured, sheltered, water) is written by the chores (`species-husbandry.ts:497-516`) and stored on the herd (`herd-state.ts:242`) but the herd observation does not publish it, so a student can never see a persistently unsecured yard - only the chore that failed.
- The walk freshness that decides cover (`guardianWalkReduction`, `species-husbandry.ts:590-620`) is not projected; the player sees `predationProtectionPct` (`herd-plan.ts:1889-1903`) without the stamp or the days of cover left.
- `assign_guardian` lives only in `manage_predation` (`predation.ts:32-72`), which has no entry in the guided action catalog (`action-catalog.ts`); a Guided Farm player cannot link a dog to a flock from the UI.
- The assignment picker the prompt asks for (fit dogs enabled, the rest disabled with "unwell", "stale walk", "cap reached") does not exist; even the Manual form is schema-driven with no fitness metadata.
- Bite liability is a journal notice (`species-husbandry.ts:1425-1436`) and never a card with the amount, the incident and its persistence; nothing on the dog page carries it.
- The Protection tab is a table of three numbers (`animals-desk.tsx:1331-1377`); there is no per-herd cover readout, no predator-control list and no uncollected-carcass row.
- The empty herd board is "No herds on the farm yet." (`animals-desk.tsx:2941-2944`); the dog-specific start ("buy a guardian dog and give it a secure, shaded yard with water") is missing.
- The claim that a dog cannot be sold is a static note; no refusal receipt exists because the verb is hidden, so the lesson "there is no product" is never taught by an attempt.

## Proposed UX

- **Entry:** Animals desk -> Herd board -> the dog herd card -> Herd page, Protection tab, using the existing tab shell (`animals-desk.tsx:1780-2030`).
- **Dog header:** dog glyph, head, health band, last walk ("day 12, 3 days of cover left"), yard chip (secured / unshaded / dry, one word each), assigned herd count and liability chip.
- **Yard card:** three separate checks - Secured, Sheltered, Watered - each with its fix button and price; a failed check reads "protection fails closed" in words.
- **Walk card:** last walk, freshness bar to zero cover, cover per protected herd and one Walk action. The dog picker lists every dog with fitness and freshness; unfit dogs stay listed but disabled with the reason under the control.
- **Assign guardian card:** herd picker by name and head, dog picker as above, and a preview of the herd's predation risk before and after - one forecast band, labelled estimate with its cover inputs.
- **Predation card:** risk by protected herd, guardian cover, priced predator-control checkboxes and the carcass row with Dispose.
- **Liability card:** the posted amount, the incident that caused it, and the sentence that it survives reassignment; no dismiss button.
- **No-product gate:** keep the sale verbs hidden, and add a read-only "Why no sale?" row that opens a plain explanation with the dispose path.
- **Primary flow:** dog page -> walk card shows stale cover -> Walk -> receipt shows freshness and cover per herd -> assignment card previews risk before and after -> assign -> predation card risk band drops.
- **Empty state:** "No working dogs yet. Buy a guardian dog and give it a secure, shaded yard with water."

## Data and server needs

- Project `yardSiting` (secured, sheltered, water) and the guardian walk stamp plus days of cover from `species-husbandry.ts:590-620` into the herd observation (`observe.ts:1457-1462`).
- Project the dog's working-cap state, assigned herd ids and predator controls from `predation.ts:269-340` beside the existing `predationRiskBand`.
- Add a guided `assign-guardian` action wrapping `manage_predation action=assign_guardian` with dog and herd pickers (`action-catalog.ts`, entity options in `entity-options.ts`).
- Carry the bite-liability record (amount, day, persisted flag) into a typed herd field instead of only a notice (`species-husbandry.ts:1405-1436`).
- Keep risk, cover and liability engine-owned; the UI reads the band and never recomputes a probability (`predation.ts`).

## Accessibility

- Keyboard path: herd list -> dog herd -> Protection tab -> action -> confirm; focus returns to the invoking button.
- Cover, yard checks and liability are icon plus text; no colour-only state (`animals-desk.tsx:180-186`).
- Numbers in head, days and dollars, tabular and unit-labelled.
- Reduced motion: the predation band updates without a pulse; the walk beat is skippable; no flashing on a bite event.
- At 360 px the yard checks and the predation card stack with no horizontal scroll; Walk and Assign are 44 px targets.
- Axe clean on the dog page with the assign and liability cards open; "Assign guardian" includes the dog and the herd it protects.

## Player mental model and learnability

- **Prerequisites:** dogs need food, water, vet care and work; a guardian protects only when fit and freshly walked.
- **Likely misconception:** "a dog in the yard is protection." The walk card shows freshness and cover, and a stale walk means zero.
- **First success:** a walked dog in a secure yard holding predators off one flock.
- **Teaching order:** feed and water -> walk -> yard -> assignment -> predation -> liability -> replacement.
- **Safe practice:** practice mode; an assignment is previewed before it links.

## Usability risks

- **A stale walk looks like cover** - prevention: the walk card shows freshness and the cover it actually yields; recovery: walk and reassign.
- **Yard defects are invisible until predation** - prevention: the three yard checks with their fixes; recovery: repair or water from the same card.
- **A bite liability is treated as a one-off notice** - prevention: the liability card shows the amount and says it persists; recovery: none - it stays on the record.
- **Trust risk: predation risk is an estimate, not a guarantee** - prevention: label it and show the cover inputs; recovery: add controls and guardians.
- **An unfit dog is assigned because every option looks the same** - prevention: disabled options stay listed with the reason under the control; recovery: vet or walk in the same dialog and assign again.

## Emotional experience and pacing

- **Before:** affection and responsibility.
- **During:** routine work, then a predation card that raises the stakes.
- **After:** relief when the flock is safe, grief at a dog's death.
- **Peak and ending:** the first predation save is the peak; the replacement purchase is the ending. Remove blame, keep responsibility.

## Juice and feedback moments

- **Walk** (level 1): the walk stamp refreshes and the cover chip rises; reduced motion: static chip; sound: none.
- **Predator turned away** (level 2): a calm "flock safe" beat with the dog marker; reduced motion: static card; sound: one bark, opt-in.
- **Bite incident** (level 2): a sober card, never a celebration; reduced motion: static card; sound: none.
- **Replacement** (level 3): the new dog appears with its stats and the yard check; reduced motion: static card; sound: quiet.

## Open questions

- Should dogs be named individuals with visible histories?
- How visible should the night's predation result be when nothing was lost?
- Should bite liability appear in the standard ruleset or only `realism_v1`?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A dog with a stale walk provides zero cover and the UI says so before the assignment.
- [ ] A bad yard fails closed, is visible as three checks, and penalizes welfare.
- [ ] An unfit or dead dog is listed but cannot be assigned, with the reason visible.
- [ ] The dog has no saleable product and the reason plus the dispose path is reachable.
- [ ] Predation losses reach the protected herd and its sale value.
- [ ] A bite liability posts once, shows its amount, and survives reassignment.
- [ ] A replacement does not restore a dead dog's protection for free.
- [ ] The walk receipt shows freshness and the cover per herd.
- [ ] The dog page at 360 px has no horizontal overflow and 44 px action targets.
- [ ] Axe reports no serious/critical violations with the assign and liability cards open.

## Core dependencies (out of scope)

- Predation, walk decay, welfare and bite probability are engine calibration; the UI displays them.
- The working-dog cap and siting rules are engine/catalog truth.
- Liability and NAV are engine settlement; the UI reconciles but never recomputes.
