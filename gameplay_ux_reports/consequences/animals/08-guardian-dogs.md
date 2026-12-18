# Guardian dogs - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/08-guardian-dogs.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - and the strongest part is the refusal. The guardian species module is explicitly non-sellable with a plain note ("A guardian dog is retired, not sold: the engine has no sale path for it", `src/_astro/src/game/herd-plan.ts:1123-1131`), and sale-class verbs are filtered out of the herd page (`src/_astro/src/components/game/animals-desk.tsx:2193-2195`). The `protection` tab renders predation risk, protection percentage, days to peak and recovery steps (`animals-desk.tsx:1432-1476`). What is absent is the partnership itself: no yard checks, no walk picker with freshness, no assignment preview and no liability card. A generic `species-chore` verb mentions walking dogs (`src/_astro/src/game/action-catalog.ts:1027-1036`) but exposes no cover consequence in the player flow.

## What the prompt asks for

- See the baseline: dog ids, head, health, care ages, last walk, yard siting, assigned herds, predator controls, owner fatigue and mortality debt.
- Name the trigger: skipped walk, feed/water/vet care, unsecured yard, unfit dog assigned, working cap exceeded, a dog's death or rising predators.
- Feel the first effect: health, welfare, care age, walk stamp, yard state, assignment, predation risk and liability change visibly.
- Watch it compound: fatigue, health decline, walk-freshness decay, lost deterrence and predation debt under clear bounds.
- See it spread: every protected herd, other livestock, neighbours, carcass disposal, shared workers, owner availability and liabilities.
- Find it again after the year boundary: health, yard, stale walks, assignments, predation history and debt.
- Act on a first warning that names cause, severity, affected ids, deadline and the enabling action.
- Recover at a real cost: feed/water/vet, walk, repair or water yard, reassign, set controls, dispose, replace, with residual damage kept.
- Face the truth that there is no product: any sale attempt is refused with a plain reason.
- Reconcile disposal and replacement cash, liabilities and NAV exactly once.
- Keep disabled unfit/stale dogs visible with their reason and show cover before/after in the assignment preview.
- Keep predation risk labelled an estimate and a missing yard check as "unknown", not "fine".

## Current UX support

Legend: yes = a dedicated player surface exists today; partial = reachable through a generic form, read-only gauge or shared component; no = nothing in the dashboard reads or lets the player do it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dog header: head, health, care ages, last walk | partial | partial | no | `SpeciesHeader` `src/_astro/src/components/game/animals-desk.tsx:779`; `CareDueCard` `:2243-2265` |
| Yard card: secured / shaded / watered checks | no | no | no | no yard surface in `animals-desk.tsx`; `GrazingPanel` `:1763` is forage, not yard |
| Walk card: last walk, freshness, cover, herds protected | no | partial | no | `species-chore` verb `src/_astro/src/game/action-catalog.ts:1027-1036`; no walk/freshness readout in desk |
| Predation card: risk, cover %, recovery steps | yes | partial | no | `ProtectionPanel` `src/_astro/src/components/game/animals-desk.tsx:1432-1476`; `predationRecoverySteps` `:1433-1437` |
| Assignment picker with fit/stale disabled reasons | no | no | no | generic disabled-option support `src/_astro/src/components/game/action-inputs.tsx:411-428`; no dog assignment options built |
| Liability card: bite risk and posted amount | no | no | no | no liability surface in `animals-desk.tsx` or `market-desk.tsx` |
| No product: sale attempt refused in plain words | yes | yes | no | `sellable: false` + note `src/_astro/src/game/herd-plan.ts:1123-1131`; filter `animals-desk.tsx:2193-2195` |
| Feed / water / vet care with bounded quantities | partial | partial | no | `RationCard` `animals-desk.tsx:567`; `husbandry-vaccinate` `action-catalog.ts:596-604` |
| Predator controls priced alongside dogs | no | partial | no | `install-wildlife-control` `src/_astro/src/game/action-catalog.ts:1087-1096` (field-targeted, not herd) |
| Carcass disposal / replacement purchase | partial | partial | no | generic `ShopDialog` `src/_astro/src/components/game/shop-dialog.tsx:211-259`; no disposal button in dog page |
| Work orders / crew / skipped walks | partial | partial | no | `WorkOrdersDesk` `src/_astro/src/components/game/work-orders-desk.tsx:77`, capacity `:184-200` |
| Preview + receipt with cover before/after | partial | partial | no | `Stage` `src/_astro/src/components/game/action-dialog.tsx:115`; receipt `:1043-1085` |
| Year-boundary carry-over of stale walks / liability | no | no | partial | History tab `animals-desk.tsx:2130-2135`; `carryover-plan.ts` |
| Sale-gate banner on the dog page | no | no | no | sale tab omitted from guardian tabs `herd-plan.ts:1127`; `SaleGateBanner` `sale-gate-banner.tsx:48` |

## Gaps

- No yard surface exists. `ProtectionPanel` (`animals-desk.tsx:1432-1476`) shows predation risk and cover but none of the three yard checks (secured, sheltered, watered); `GrazingPanel` (`:1763`) is forage cover, not yard siting.
- Walk freshness has no readout. The description of `species-chore` names "walk the guardian dogs" (`action-catalog.ts:1031`), but the herd page exposes no last-walk stamp, freshness band or cover-per-herd consequence (`animals-desk.tsx:1432-1476`).
- Assignment has no picker. `SelectControl` can disable options with a visible reason (`action-inputs.tsx:411-428`), but no dog/herd assignment options or before/after cover preview are built into the guardian page.
- No liability card exists. Neither `animals-desk.tsx` nor `market-desk.tsx` exposes bite risk or a posted liability amount; a bite incident would be only a journal line.
- Predator controls are field-targeted (`install-wildlife-control`, `action-catalog.ts:1087-1096`), not offered as priced checkboxes beside the dogs.
- Sale refusal is structural rather than experiential: the player cannot attempt a sale and read a plain refusal, because sale verbs are filtered (`animals-desk.tsx:2193-2195`). The explanatory note exists on the protection panel (`:1471-1473`) but not at a sale entry point.
- Raw ids are printed (`herd.id` `animals-desk.tsx:1985`, `hive.colonyId` `apiary-desk.tsx:221`); the inbox renders `entry.tool` (`journal-panel.tsx:533`) despite `toolLabel` (`tool-labels.ts:66`).
- Action buttons are 28 px (`button.tsx:25`, `animals-desk.tsx:1642-1650`), below the 44 px target.

## Proposed UX

**Mode presentation.** Guided Farm leads with the yard and walk cards and the protection panel, using restrained level-2 feedback for a predator save and a level-3 replacement beat that never celebrates a death. Manual exposes feed, species-chore and retirement through schema forms at level 1 (`src/_astro/src/game/action-catalog.ts:1027-1036`); a sale attempt is refused in words rather than silently filtered (`src/_astro/src/components/game/animals-desk.tsx:2193-2195`). The AI cockpit shows predation calls, deltas and rejected codes as status and log lines (`src/_astro/src/islands/AIScreen.tsx:87`, `:253`, `:636`) with cancel (`:406`), at juice 0-1 and without treating the dog as a character. The autonomy label persists (`src/_astro/src/components/game/farm-summary.tsx:299`, `:303`).

- **Entry and header:** Animals desk → dog card → Herd page. `SpeciesHeader` (`animals-desk.tsx:779`) shows head, health, care ages, last walk in days and the assigned-herd count; keep the non-saleable note visible (`herd-plan.ts:1129-1130`).
- **Yard card (new section on Home):** secured, sheltered and watered as three separate checks, each with a word ("unshaded", "dry") and an icon, plus one-tap priced Repair yard and Water yard actions ending on receipts. A missing check reads "unknown", never "fine".
- **Walk card (new tab or Home section):** last walk, freshness band, the cover it provides and the herds it protects. "Walk dogs" opens the shared action dialog with a picker listing each dog's fitness and walk freshness; the preview shows cover before/after and the receipt shows the freshness restored and cover per herd.
- **Protection tab (reuse `ProtectionPanel`, entity pickers):** risk band, cover percentage, days to peak and recovery steps. "Assign guardian" lists only fit, freshly walked dogs; unfit, stale-walk and cap-reached dogs stay listed and disabled with the reason under the control (`action-inputs.tsx:221-223`). The preview names dog, herd and cover before and after.
- **Liability card (new):** bite risk band, the incident that caused it and the posted amount, with a sober treatment - no celebration. The amount persists after reassignment.
- **Predator controls (reuse action dialog):** priced checkboxes with the cost shown before the tick, presented beside the dogs rather than only on the field desk.
- **No-product gate (reuse sale-gate language):** keep a "Sell" row on the page that is disabled but visibly explains "Working dogs have no product outlet; retire or dispose instead" - the refusal is teachable, not merely structural. A disposal receipt posts the charge; a later Shop purchase is a replacement, not a free restore.
- **Records and plan queue:** stage feed → walk → repair yard → assign; a skipped walk appears as a missed task in `WorkOrdersDesk`. No new desk is required.

## Data and server needs

- Session GET publishes `session.view()`, `latestTurnContext()` and `currentInbox()` (`src/_elysia/app/src/routes/sessions.ts:58-65`); preview and history routes exist (`:144-159`, `:182`). The UI needs per-dog projection of: health, care ages, last-walk stamp/freshness, yard secured/sheltered/watered, fitness, working-cap use, assigned herds, predator controls, owner fatigue, bite liability amount and predation history/debt.
- Publish a cover-before/after value for the assignment preview and the walk receipt; `herd.predationProtectionPct` (`animals-desk.tsx:1446-1451`) is the seed but has no named inputs.
- Publish a plain refusal reason for a sale attempt on a working dog, so the UI can show it rather than silently hiding the verb (`animals-desk.tsx:2193-2195`).
- Keep raw ids in technical details; use `toolDisplayName` (`tool-labels.ts:80`) for inbox rows instead of `entry.tool` (`journal-panel.tsx:533`).
- Server redaction covers provider keys and provenance (`src/_elysia/app/src/redact.ts:26-45`, `:47-74`); preserve the autonomy label (`farm-summary.tsx:299`, `:303`).

## Accessibility

- Keyboard: dog list → Herd page → tablist (`animals-desk.tsx:2004-2033`) → yard/work → action → confirm; dialog focus trap and Escape discard (`action-dialog.tsx:76`, `:264`).
- Cover, health, yard checks, liability and walk freshness are icon + text; yard state is words ("secured", "unshaded") plus icon.
- Numbers in head, days and dollars with `tabular-nums` (`animals-desk.tsx:970-973`); a missing yard check reads "unknown".
- 44 px targets are not met by `size="sm"` (28 px, `button.tsx:25`); walk and assign buttons need 44 px.
- At 360 px yard checks and the predation card stack; `LineTable` (`animals-desk.tsx:908`) needs a one-column fallback.
- Reduced motion: no flashing on a bite or predation event; the predation overlay settles instantly; ARIA live receipt remains (`action-dialog.tsx:1065`).
- Axe-clean with assignment and liability dialogs open; "Assign guardian" accessible name includes dog and herd.

## Player mental model and learnability

- **Prerequisites:** dogs need food, water, vet care and work; a guardian protects only when fit and freshly walked.
- **Likely misconception:** "a dog in the yard is protection." The assignment card must show fitness and walk freshness, and a stale walk means zero cover.
- **First success:** a walked dog in a secure yard holding predators off one flock.
- **Teaching order:** feed/water → walk → yard → assignment → predation → liability → replacement.
- **Safe practice:** Practice mode; an assignment is previewed before it links; a sale attempt is refused without ending the run.

## Usability risks

- **A stale walk looks like cover** - prevention: assignment card shows freshness and actual cover; recovery: walk and reassign, with the gap kept in history.
- **Yard defects are invisible until predation** - prevention: yard card lists secured/sheltered/watered as three checks; recovery: repair or water from the same card.
- **A bite liability is treated as a notice** - prevention: liability card shows amount and persistence; recovery: none - it stays on the record.
- **Trust risk: predation risk is an estimate, not a guarantee** - prevention: label it and show the cover inputs behind it; recovery: add controls and guardians.
- **An unfit dog is assigned because the picker looks uniform** - prevention: disabled options stay listed with reason under the control (`action-inputs.tsx:221-223`); recovery: vet or walk from the same dialog and assign again.
- **Disabled sale with no visible reason** - prevention: a sale row stays on the page with the plain "no product outlet" reason; recovery: retire or dispose with a receipt.

## Emotional experience and pacing

- **Before:** affection and responsibility.
- **During:** routine work, then a predation card that raises the stakes; no juice during the assignment form.
- **After:** relief when the flock is safe, grief at a dog's death handled without celebration.
- **Peak and ending:** the first predation save is the peak; the replacement purchase is the ending. Remove blame, keep responsibility.

## Juice and feedback moments

- **Walk** (level 1): walk stamp refreshes and cover chip rises; reduced motion: static chip; sound: none.
- **Predator turned away** (level 2): calm "flock safe" beat with dog marker; reduced motion: static card; sound: one bark, opt-in.
- **Bite incident** (level 2): sober card, never celebration; reduced motion: static card; sound: none.
- **Replacement** (level 3): new dog appears with stats and yard check; reduced motion: static card; sound: quiet.

## Open questions

- Should dogs be named individuals rather than ids?
- How visible should the night's predation results be without turning every dawn into an alert?
- Should bite liability appear in the standard ruleset or only in a realism ruleset?
- Does a disabled "Sell" row teach the no-product rule better than hiding it?

## Acceptance criteria

- [ ] A student can feed, walk, repair the yard and assign a guardian without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation (`action-dialog.tsx:115`).
- [ ] Results appear in journal/inbox and are inspectable (`journal-panel.tsx:129`).
- [ ] A dog with a stale walk provides zero cover and the UI says so.
- [ ] A bad yard fails closed and penalizes welfare, with each check named.
- [ ] An unfit or dead dog cannot be assigned, and the reason is visible.
- [ ] The dog has no saleable product and every attempt is refused in plain words.
- [ ] Predation losses reach protected herds and their sale value.
- [ ] A bite liability posts once, survives reassignment and is never celebrated.
- [ ] A replacement does not restore a dead dog's protection for free.
- [ ] Feed/water are bounded, unit-labelled and defaulted to the reserve gap (`action-inputs.tsx:46-56`, `:78-87`).
- [ ] The assignment picker disables unfit/stale dogs with reasons and previews cover before/after.
- [ ] The dog page at 360 px has no horizontal overflow and 44 px targets.

## Core dependencies (out of scope)

- Predation, walk-freshness decay, welfare and bite probability are engine calibration; the UI displays them and never derives the outcome.
- Working-dog cap and yard-siting rules are engine/catalog truth; a stale walk giving zero cover is an engine result.
- Liability, disposal and replacement settlement and NAV are engine settlement; the UI reconciles receipts.
- Year-boundary carry-over of stale walks, assignments and predation debt depends on engine persistence; unpublishable values stay unavailable rather than invented.
