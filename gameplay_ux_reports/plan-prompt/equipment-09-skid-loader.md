# Skid loader - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-09-skid-loader.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the loader can be bought and configured and structure repair tools exist, but no dashboard surface lists structures with condition, spoilage risk or a repair suggestion, so the loader's job is invisible.

## What the prompt asks for

- Acquire and run a loader for `construct` work that restores structures.
- Make attachment configuration real: bucket, blade and forks are states, not labels.
- Show the value: structure condition and resale restored, spoilage avoided.
- Distinguish repairing the loader from repairing a structure.
- Keep wear, fuel, service and resale visible on a modest machine.
- Block a mismatched attachment with "Switch to forks".
- Show missing materials with a purchase link and grounded-site reasons with a wait forecast.
- Show the spoilage consequence of a failed bin in plain words.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy/lease loader | partial | partial | no | `buy_machine`/`lease_machine` generic forms |
| Attachment configuration | partial | partial | no | `configure_machine` specialist form; no attachment chip |
| Structure list with condition | no | no | no | Structures are observed (`observe-views.ts:1859-1874`) but never rendered; `holdings-card.tsx` has no structure rows |
| Construct/repair job | partial | partial | partial | `repair_structure` and work-order tools as generic forms |
| Repair loader vs structure | partial | partial | no | Two different tools, but no labels or cards explaining the difference |
| Spoilage consequence | no | no | no | Not surfaced in any game screen |
| Grounded/materials blocks | no | partial | no | Server codes in the journal |
| Auction net preview | partial | partial | no | Generic auction tools |

## Gaps

- `TurnContext` does not project structures at all, so the Guided Farm and Manual cannot show a bin or shed condition bar even though the observation carries condition, resale value and stormDamagePct.
- There is no structure card and no "Repair" suggestion when condition drops, so the loader is a solution without a problem statement.
- Attachment state is not visible on the machine card; the mismatch error is a server code.
- Spoilage from a failed structure is never explained, so the loader's protective value is invisible.
- Loader fuel, hours and service are absent from the machine projection (`observation.ts:83-94`).

## Proposed UX

- **Structures card** in the Guided Farm rail and Manual: bin, shed and silo rows with a condition bar plus numeric value, resale value, spoilage multiplier and a Repair button when condition drops.
- **Loader card**: condition, hours, 70 L tank, fuel, service countdown and an attachment chip (bucket/blade/forks).
- **Construct job preview**: required attachment, hours, fuel, wear, materials and expected condition gain; a mismatched attachment is blocked with a one-click "Switch to forks".
- **Repair structure dialog**: damage breakdown (storm damage capped), materials, labour, loader hours, resulting condition and resale.
- **Spoilage callout** when a bin fails: "each failed structure adds 0.25 spoilage" in plain words, with the affected lot and a repair action.
- **Auction card** with hammer, commission, transport and net.
- Primary flow: structure bar turns amber -> Repair suggestion -> attachment check -> construct preview -> run -> condition/resale rise, spoilage falls.

## Data and server needs

- Project structures (`id`, `condition`, `resaleValueCents`, `stormDamagePct`, `cause`, enabling tool) from the observation into `TurnContext`; add `StructureView` to `src/_elysia/app/src/protocol.ts`.
- Extend `TurnContext.machines` with attachment id, fuel, hours and service; type it in the protocol.
- Expose the spoilage contribution per structure and the stored lots it affects (the observation already computes bin dust/combustion risk).
- Return materials required and expected condition gain in `POST /api/sessions/:sessionId/preview` results.
- Keep seed redaction.

## Accessibility

- Condition bars have numbers; spoilage risk is text + icon.
- Keyboard path from structure list to job preview to confirm.
- Attachment names are explicit; reduced motion keeps bars static.
- Units (bu, %, $) are tabular and explicit.

## Acceptance criteria

- [ ] A student can repair a structure with the loader without reading JSON.
- [ ] Attachment state is required and visible.
- [ ] Structure condition, resale and spoilage consequences update visibly after repair.
- [ ] Repairing the loader and repairing a structure are clearly different actions.
- [ ] Grounded or under-resourced jobs are blocked with a next step.
- [ ] Auction preview shows net cash and NAV.
- [ ] Loader and structure state persist across save and year boundary.

## Core dependencies (out of scope)

- Structure condition, storm-damage cap, spoilage contributions and resale are server-side.
- Construct work-order binding and attachment effects are engine mechanics.
- Auction settlement and lien rules are core.
- The loader's zero-day lead and used condition are catalog facts.
