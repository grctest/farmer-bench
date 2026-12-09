# Potato harvester (2-row trailed) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-29-potato-harvester-2row.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - harvest, root storage and sale tools exist, but no pre-lift dialog, storage handoff, cure/grade panel or cellar capacity chip is present, so the player cannot see the bottleneck the prompt is built around.

## What the prompt asks for

- Weigh owning, leasing or hiring the lift, with the 35-day lead obvious before committing.
- Potato-only scope, 150 hp tractor and 2 ac/h pace legible before the pass.
- Storage as the real bottleneck: a full cellar blocks lifting and explains why.
- Stone, frost, mud and bruise risk visible before the pass; grade loss visible after.
- Full machine life: acquire, lift, cure, store, service, repair, winter lay-up, resell.
- A pre-lift dialog (acres, expected tonnes/cwt, soil moisture, stone class, frost, bruise-risk meter, storage destination and free capacity, pass hours, cost preview).
- A pass card and a cure/grade panel (cure stage, temperature band, grade chips, damage reasons, projected value).
- A journal entry with acres, tonnes, grade, damage, fuel, hours, condition and cash.
- An AI-cockpit trace of the planned lift, refusals and the cure/grade outcome.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy / lease with 35-day lead | partial | partial | no | `buy_machine` / `lease_machine` specialist forms; no price triad or lead-time display (`shop-dialog.tsx`) |
| Compare with contractor | no | partial | no | `get_contractor_market` / `hire_contractor` tools exist; no comparison panel and no honest "not available" card |
| Configure 150 hp tractor + operator, potato scope | partial | partial | no | `configure_machine` raw form; field picker is unfiltered (`action-catalog.ts#fieldTargets`) |
| Lift with live pass | partial | partial | no | `Harvest a field` action exists; no pass card, pace or storage fill |
| Choose storage / capacity check | partial | partial | no | `store_root_crop` exists as a form; root-store capacity is not projected into `TurnContext` |
| Cure / grade / damage reasons | no | no | no | No cure stage, grade chips or damage breakdown anywhere in the dashboard |
| Journal with tonnes, grade, damage, cash | no | partial | no | `journal-panel.tsx` shows code/message only; inbox text depends on the tool |
| Service / repair / lay up / resell | partial | partial | no | Specialist tools; no machine dossier |

## Gaps

- No cellar capacity is visible before lifting: `TurnContext` has no root-storage projection, and `records.ts` only emits id/label/detail (capacity is not in `DETAIL_KEYS`).
- No pre-lift risk surface: stone load, bruise risk and frost data are already in `context.fields` (see `projectFieldBlocks` in `observe-views.ts`) but `view-model.ts#fieldTiles` keeps only crop, stage and acres.
- The pass and cure stages have no UI; `harvest_field` submits and returns an envelope summary.
- `journal-panel.tsx` cannot attribute grade loss to the lift because `ToolEnvelopeSummary` has no numeric details.
- No machine identity or attachment/detail view in Guided Farm; Manual's `holdings-card.tsx` shows condition only.

## Proposed UX

- **Harvester shop card** with 2-row trailed badge, 1.8 m, 2 ac/h, "Potato only", 150 hp, Buy $68,000 / Resale $35,700 / Lease $1,530-month, 35-day delivery, and "Compare with hiring" opening a quote sheet (own vs lease vs contractor, or an honest "No potato-lift contractor in this area yet" state).
- **Pre-lift wizard.** Field summary first: acres, expected tonnes/cwt, soil moisture, stone class with bruise-risk meter, frost forecast, then storage destination with a capacity bar ("Cellar: 820 of 1,000 cwt used, 180 cwt free"), pass hours and cost preview. If the store is full, the primary button is replaced by "Make room" with Sell / Move / Expand choices.
- **Pass card.** Acres, tonnes lifted, storage fill bar, a "slow pass: 2 ac/h" note, and Stop at boundary.
- **Cure / grade panel.** Cure stage (curing / holding), temperature band, grade chips (US No. 1 / No. 2 / cull), damage reasons (stones, bruise, frost, disease) and projected sale value. Each reason links to the field or storage decision that caused it.
- **Storage handoff.** Destination structure, capacity before/after, and a block reason with the next enabling action.
- **Machine dossier** shared with other equipment: condition, hours, service due, attachment, operator, next action.
- **Journal.** One sentence plus a numbers table (acres, tonnes, grade, damage, fuel, hours, condition, cash) and a link to the stored lot.

## Data and server needs

- Project root-storage structures and lots into `TurnContext`: capacity, used weight, unit (cwt / short ton), moisture, temperature, clamp state, condition. `storageView` already exists in the observation tail; it is simply not projected.
- Project per-machine detail (hours, fuel, attachment, condition, laid-up state) and a `storage` card summary in `protocol.ts`.
- Add per-call numeric `details` to `TurnResultView` (or require the harvest/storage tools to return structured data that the UI can render) so grade and damage reach the journal.
- Surface `stoneLoad`, `stoneBruiseRiskPct` and the potato cure forecast from `context.fields` in the field tile; no engine change is required.
- Contractor availability must come from the existing contractor catalog; the UI should show an unavailable state rather than inventing a service.

## Accessibility

- Keyboard path field → Lift → storage → confirm, with focus trapped in the wizard and restored to the field tile on close.
- Storage fill bar as a labelled progress element ("Cellar: 820 of 1,000 cwt"), grade and damage as text plus chips, never colour alone.
- All weights show units (cwt, t, short ton) and offer an inline conversion; tables use tabular numbers and captions.
- Reduced motion: no shaking or animated damage effects; progress updates discretely (`global.css` already gates `fb-rise`).

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can compare owning versus hiring before buying.
- [ ] The 35-day lead and the price/residual/lease figures are clearly distinct.
- [ ] Storage capacity is checked before lifting, and a full store blocks with a next step.
- [ ] Stone, frost, mud and bruise risk are visible before commitment.
- [ ] The cure and grade outcome, including damage reasons, is visible afterwards in the journal and on the lot.
- [ ] A bad lift is visibly worth less at sale, not just flagged.

## Core dependencies (out of scope)

- Potato cure and grade modelling, stone ingestion and bruise math live in the engine; the UI can only display their results.
- A potato-lift contractor service may not exist in the core catalog; the frontend must show an honest unavailable state rather than invent one.
- Full-store preflight currently covers bushel lots only; root-store capacity checks are a core dependency. The UI should still show cellar capacity from the root-store numbers it can read.
