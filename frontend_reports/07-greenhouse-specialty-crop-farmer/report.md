# The greenhouse / protected high-value crop farmer

## Verdict
**Playable with manual fallback.** Climate control and protected-field work are reachable in Manual because they are field-scoped, but transplants and postharvest processing are blocked by hidden batch, line and lot ids, and Guided has no greenhouse verbs.

## Player loop
Build a protected structure, enable and tune climate, raise transplants, plant high-value crops, scout sticky cards, release beneficials, spray within label windows, harvest, run the wash/pack/cool/grade line, and sell direct or through specialty contracts while repaying structure and line capital.

## Required actions
- Orientation: `get_protected_structure_status`, `manage_greenhouse` (`status`), `get_field_status`, `get_postharvest_status`, `get_observation`.
- Capital and climate: `build_protected_structure`, `manage_greenhouse` (`enable`, `climate`).
- Transplants: `raise_transplants`, `plant_transplants`, `plant_field`.
- Planting and tending: `manage_greenhouse` (`scout`, `beneficials`), `release_beneficials`, `spray_field`.
- Harvest and postharvest: `harvest_field`, `build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status`.
- Sale: `sell_direct`, `sell_spot`, `sign_specialty_contract`, `settle_specialty_contract`, `sign_marketing_contract`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
Manual is the full tool browser; entity pickers exist only for the eight `TurnContext` lists (`observation.ts:193-212`). `manage_greenhouse` is field-scoped, so it is one of the better-covered specialist tools. The AI cockpit only launches a separate benchmark job.

| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Structure / climate / postharvest status | No | Yes - read tools output to Inbox | Logs only | No greenhouse card |
| Build structure | No | Yes - field picker works | Generic job only | Capital and resale value not previewed |
| Enable / set climate | No | Yes - field picker, mode enum | No | No setpoint/humidity history |
| Raise transplants | No | Yes | No | No batch expiry view |
| Plant transplants | No | No - `batchId` has no entity list | No | Establishment bonus unreachable |
| Plant / scout / spray | Yes - generic field actions | Yes | No | Sticky counts and disease factor not shown |
| Release beneficials | No | Partial - `lotId`/beneficial id have no pickers | No | No beneficial inventory view |
| Harvest | Yes | Yes | No | Trim/grade outcome only in Inbox |
| Build postharvest line | No | Yes - kind field | No | No capacity or cost preview |
| Process harvest lot | No | No - `lineId` and `lotId` have no entity lists | No | Graded lots cannot be produced |
| Sell direct / specialty | No - only `sell_product` | Yes - `sell_direct`; contract ids hidden | Generic job only | No channel capacity or standing |
| Advance | Yes | Yes | Yes | None |

## Critical gaps
- `plant_transplants` needs a transplant `batchId`, and `process_harvest_lot` needs `lineId` and `lotId`; none of these are in `TurnContext`, so the fields are omitted in Manual (`schema-form.tsx:378`) and the actions cannot be completed.
- Guided has no protected-cultivation actions: no build, climate, transplant, beneficial or postharvest verbs in `action-catalog.ts:41-337`.
- No greenhouse card: covered acres, climate mode, humidity drift, sticky counts, disease factor, transplant alerts and line capacity are only in raw tool output.
- No postharvest line status or graded-lot inventory; the wash/pack/cool/grade stage is invisible.
- `sell_direct` and specialty contracts are Manual-only; Guided can only use the generic product sale.
- The Shop is unreachable and no seed/opening-scenario can be selected.

## Recommended UX
- Add a **Greenhouse** card: covered acres, climate mode/setpoint/humidity, sticky counts, disease factor, transplant batches with expiry and a Plant button, and postharvest line capacity.
- Add transplant batches, postharvest lines and inventory lots to `TurnContext` as entity options.
- Add Guided actions: Build structure, Enable climate, Set climate, Raise transplants, Plant transplants, Release beneficials, Process harvest lot, Sell direct.
- Show a graded-lot table with grade, quantity and channel price after processing.
- Warn in the Spray dialog when beneficials were released recently.
- Wire the Shop and add seed/opening-scenario controls.

## Priority
P2 - climate and growing work, but the transplant and postharvest half of the protected enterprise is blocked.

## Acceptance script
1. Start a fixed-seed 365-day session.
2. Build a 0.5-acre protected structure on a field; confirm capital and NAV.
3. Enable climate and set vent/heat setpoints; confirm nightly energy posts.
4. Raise transplants, then plant the batch into the field from a batch picker.
5. Scout sticky cards and release a beneficial from an inventory picker.
6. Harvest, process the lot on a postharvest line, and confirm a positive graded lot.
7. Sell the graded lot direct and confirm cash and receivables post once.

## Core dependencies (out of scope)
- None: `build_protected_structure`, `manage_greenhouse`, `raise_transplants`, `plant_transplants`, `build_postharvest_line`, `process_harvest_lot`, `sell_direct` and `sign_specialty_contract` are registered.
- The fixed-seed protected-cultivation margin and structure/line payback (GRH-01) live in `src/farmbench` and are not re-audited here.
