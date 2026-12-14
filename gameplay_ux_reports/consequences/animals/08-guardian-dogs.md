# Guardian dogs - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/08-guardian-dogs.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a guardian dog is fed, treated and mapped like any herd, but every guardian-specific surface (walk freshness, yard checks, assignment, predation cover, bite liability and the no-product refusal) is missing from the dashboard.

## What the prompt asks for

- See the baseline: dog ids, head, health, care ages, last walk, yard siting, assigned protected herds, predator controls, owner fatigue and mortality debt.
- Name the trigger: a skipped walk, feed, water or vet care, an unsecured yard, an unfit dog assigned, the working cap exceeded, a dog's death, or rising predators.
- Feel the first effect: health, welfare, care age, walk stamp, yard state, assignment, predation risk and liability change visibly.
- Watch it compound: fatigue, health decline, walk-freshness decay, lost deterrence and predation debt accrue under clear bounds.
- See it spread: every protected herd, other livestock, neighbours, carcass disposal, shared workers, owner availability and liabilities.
- Find it after the year boundary: health, yard, stale walks, assignments, predation history and debt survive the rollover.
- Act on the first warning: a dog card naming cause, severity, affected ids, deadline and the enabling action before the flock is lost.
- Recover at a real cost: feed, water, vet, walk, repair or water the yard, reassign, set controls, dispose, replace - charged once and bounded.
- Face the truth that there is no product: a working dog cannot be sold, and any attempt is refused with a plain reason.
- Reconcile disposal and replacement cash, liabilities and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dog header: ids, health, care ages, last walk, yard, assigned herds | partial | partial | no | Generic herd card and tabs `animals-desk.tsx:552-756,930-995`; `herdSections` `herd-plan.ts:128-235`; no walk, yard or assignment |
| Yard card: secured, sheltered, watered as three checks | no | no | no | `yardSiting` is herd state written at purchase `registry-livestock-sales.ts:2259-2267`; no observation reads it |
| Walk card: last walk, freshness, cover, protected herds | no | partial | no | Walk chore is a Manual tool `species-husbandry.ts:43-48`; stamp `species-husbandry.ts:463-475`; decay `livestock-tick.ts:1790-1793`; no card |
| Guardian assignment: fitness, freshness, herd, cover preview | no | partial | no | `assign_guardian` is Manual-only `predation.ts:308-347`; no guided verb |
| Predation card: risk by herd, cover, controls, carcasses | no | partial | no | Risk view published `observe-views.ts:3655-3667`; `predationRiskView` `predation.ts:668-699`; nothing reads it |
| Liability card: bite risk, posted liability, incident | no | no | no | Bite probability and posted liability `wellbeing-system.ts:186-302`; no projection or UI |
| Sale gate: deadstock refusal and the no-product reason | partial | partial | no | Generic sale block is withdrawal-only `herd-plan.ts:625-652`; guardian has no products `animals.json:133-149`; no dog copy |
| Guided actions: walk, repair yard, assign, set controls, dispose, replace | partial | yes | no | Generic feed/water/treat/buy/sell `action-catalog.ts:208-300`; controls and assignment only via `manage_predation` `registry/predation.ts:27-72` |
| Warning naming cause, severity, ids, deadline, action | partial | partial | no | Per-herd alert list `herd-plan.ts:572-600`; suggestions check only heat/bedding/withdrawal `suggestions.ts:222-258` |
| Year-boundary persistence visible | no | no | no | No frontend reads prior-year walk, yard, assignment or predation history |
| Empty state naming a dog, a yard and a flock | no | no | no | Generic "No herds on the farm yet" `animals-desk.tsx:934-935` |
| Reconcile disposal and replacement once | partial | partial | no | Shared settlement ticket `action-dialog.tsx:249-360`; no dog-level reconciliation |

## Gaps

- There is no predation or guardian surface anywhere in `src/_astro`. A full-text search for `predation`, `guardian` or `working dog` finds only the generic livestock desk.
- The observation already publishes `predationRiskBand`, `predationProtectionPct`, `predationRecoverySteps`, `daysToPeak` and `historicalEvents` per herd (`observe-views.ts:3655-3667`), and the protocol's herd entries are untyped (`protocol.ts:1200`), so the data arrives and is simply discarded.
- A dog's walk stamp and yard siting decide real cover (`species-husbandry.ts:590-630`), but neither is projected, so a stale walk is indistinguishable from a fresh one.
- The working-dog cap of four (`livestock-constants.ts:16`) is enforced at purchase (`registry-livestock-sales.ts:1927-1934`) but the shop and map never show "3 of 4 working dogs".
- Bite liability is posted to the ledger (`wellbeing-system.ts:267-302`) and nothing shows the amount, the incident or that it persists after reassignment.
- The farm map has no dog glyph: `SPECIES_GLYPHS` lists cow, sheep, goat, pig, poultry, horse, rabbit, bee, fish and worm (`farm-board.tsx:49-74`), so a guardian dog falls back to the initials `GUA`.
- The guided catalog has no Walk dogs, Assign guardian or Repair yard verb (`action-catalog.ts:208-300`); all three require Manual tool names.
- The herd page offers a Breeding tab and a cull quote for a working animal with no breeding or sale product, which invites the wrong action.
- The empty state and the hints do not name a working dog; `actionHint` has no dog entry (`hints.ts:3-49`).

## Proposed UX

- **Entry:** Animals desk -> Working animals -> Dog card. The card shows a dog glyph, head, health chip, walk-freshness chip and a yard chip (3/3 checks). One page, opened from the map's dog tile.
- **Dog header:** id (and an optional player name), health, care age, last walk with a freshness bar, yard status as three icon + text checks, and the protected herds as linked chips.
- **Yard card:** Secured / Sheltered / Watered, each with a one-line fix and cost, plus a `Repair yard` or `Water yard` verb. A failed check shows what protection is lost, not just a red badge.
- **Walk card:** last walk day, freshness, current cover percentage and the herds it protects. `Walk dogs` is one click with a time cost; a stale walk reads "Cover 0%" in words.
- **Assignment card:** dog picker (fitness and freshness shown), herd picker, and a preview of before/after cover before `Assign`. An unfit or stale dog is disabled with the reason and the next valid action.
- **Predation card:** per protected herd, the risk band, the controls and their efficacy, uncollected carcasses, and `Set control` / `Dispose` verbs. A risk is labelled an estimate with the factors behind it.
- **Liability card:** the posted amount, the incident that caused it and the note that it stays on the record; no dismiss button.
- **Sale gate:** Sell is disabled with "A working dog has no saleable product; keep it, or dispose with a posted charge." `Keep` and `Dispose` remain.
- **Primary flow:** Dogs card -> walk chip is stale -> Walk dogs -> assignment preview shows cover 0% -> 38% -> Assign to Flock A -> predation risk drops -> a bite posts liability -> replace after a loss with the yard check shown again.

## Data and server needs

- Publish `yardSiting`, the guardian walk stamp and freshness, `guardianHerdIds` and the dog's working-animal flag in the herd projection (`species-husbandry.ts:463-475,617`; `predation.ts:276-299`).
- Type the predation readout in `protocol.ts` instead of leaving herds as `unknown` (`protocol.ts:1200`), so the UI can show risk band, avoided-risk percent, recovery steps and days to peak.
- Project posted guardian-dog liability (`wellbeing-system.ts:267-302`) into the records or finance slice.
- Add a bounded `desks.workingAnimals` slice if the per-herd block grows beyond the herd projection.
- Add Walk dogs and Assign guardian to the guided action catalog as first-class verbs backed by `perform_species_chore` and `manage_predation`.

## Accessibility

- Keyboard path: Animals desk -> Working animals -> dog card -> tab (Home, Yard, Walk, Predation, Liability, History) -> action -> Review -> Do it.
- Cover, health, yard checks and liability are icon + text, never colour alone.
- Numbers in head, days, percent and dollars, in `tabular-nums`, with an `Estimate` badge on predation risk and a `Settled` badge on liability.
- Reduced motion: the predation overlay and dog marker settle instantly; no flashing on a bite or predation event.
- Plain copy for deterrence, cover, guardian, deadstock and disposal, each with a first-use glossary entry; the glossary has none of these today (`glossary.ts:18-430`).

## Player mental model and learnability

- **Prerequisites:** dogs need food, water, vet care and work; a guardian protects only when it is fit and freshly walked.
- **Likely misconception:** "a dog in the yard is protection." The assignment card shows fitness and walk freshness side by side, and a stale walk reads zero cover.
- **First success:** a walked dog in a secure yard holding predators off one flock for a night.
- **Teaching order:** feed and water -> walk -> yard checks -> assignment -> predation -> liability -> replacement.
- **Safe practice:** Practice mode; an assignment is previewed before it links, and a sale attempt is refused with a plain reason rather than a hidden gate.

## Usability risks

- **A stale walk looks like cover** - prevention: the dog card pairs the walk stamp with the cover percent and the assignment preview repeats it; recovery: walk and reassign in one guided sequence.
- **Yard defects are invisible until predation** - prevention: the yard card lists secured, sheltered and watered as three separate checks with fixes; recovery: repair or water, with the cost previewed.
- **A bite liability is treated as a notice** - prevention: the liability card shows the amount and says it persists; recovery: none - it stays on the record, and the card says so.
- **Trust risk: predation risk is an estimate, not a guarantee** - prevention: label it and show the factors (predator peak, controls, guardians); recovery: add controls and freshly walked dogs.

## Emotional experience and pacing

- **Before:** affection and responsibility - the pack depends on you.
- **During:** routine work, then a predation card that raises the stakes while the screen stays calm.
- **After:** relief when the flock is safe, grief at a dog's death.
- **Peak and ending:** the first predation save is the peak; the replacement purchase is the ending. Remove blame, keep responsibility.

## Juice and feedback moments

- **Walk** (level 1): the walk stamp refreshes and the cover chip rises; reduced motion: static chip; sound: none.
- **Predator turned away** (level 2): a calm "flock safe" beat with the dog marker beside the protected herd; reduced motion: static card; sound: one bark, opt-in.
- **Bite incident** (level 2): a sober card, never a celebration, with the posted amount; reduced motion: static card; sound: none.
- **Replacement** (level 3): the new dog appears with its stats and the yard check, not a restored protection value for free; reduced motion: static card; sound: a quiet kennel sound, opt-in.

## Open questions

- Should dogs be named individuals with persistent identity, or anonymous working units with ids?
- How visible should the night's predation results be - a morning card, or only the resulting loss in the herd history?
- Should bite liability appear in the standard ruleset or only in a realism preset?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A dog with a stale walk provides zero cover and the UI says so in words.
- [ ] A bad yard fails closed, penalizes welfare, and names which of the three checks failed.
- [ ] An unfit or dead dog cannot be assigned, and the reason and next action are shown.
- [ ] The dog has no saleable product and every sale attempt is refused with a plain reason.
- [ ] Predation losses reach the protected herds and their sale value.
- [ ] A bite liability posts once, is visible, and survives reassignment.
- [ ] A replacement does not restore a dead dog's protection for free.

## Core dependencies (out of scope)

- Predation, walk decay, welfare and bite probability are engine calibration; the UI displays them.
- The working-dog cap and siting rules are engine/catalog truth.
- Liability and NAV are engine settlement; the UI reconciles but never recomputes.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - There is no predation or guardian surface anywhere in `src/_astro`. A full-text search for `predation`, `guardian` or `working dog` finds only the generic livestock desk.
  - The observation already publishes `predationRiskBand`, `predationProtectionPct`, `predationRecoverySteps`, `daysToPeak` and `historicalEvents` per herd (`observe-views.ts:3655-3667`), and the protocol's herd entries are untyped (`protocol.ts:1200`), so the data arrives and is simply discarded.
  - A dog's walk stamp and yard siting decide real cover (`species-husbandry.ts:590-630`), but neither is projected, so a stale walk is indistinguishable from a fresh one.
  - The working-dog cap of four (`livestock-constants.ts:16`) is enforced at purchase (`registry-livestock-sales.ts:1927-1934`) but the shop and map never show "3 of 4 working dogs".
  - Bite liability is posted to the ledger (`wellbeing-system.ts:267-302`) and nothing shows the amount, the incident or that it persists after reassignment.
  - The farm map has no dog glyph: `SPECIES_GLYPHS` lists cow, sheep, goat, pig, poultry, horse, rabbit, bee, fish and worm (`farm-board.tsx:49-74`), so a guardian dog falls back to the initials `GUA`.
  - The guided catalog has no Walk dogs, Assign guardian or Repair yard verb (`action-catalog.ts:208-300`); all three require Manual tool names.
  - The herd page offers a Breeding tab and a cull quote for a working animal with no breeding or sale product, which invites the wrong action.
  - The empty state and the hints do not name a working dog; `actionHint` has no dog entry (`hints.ts:3-49`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
