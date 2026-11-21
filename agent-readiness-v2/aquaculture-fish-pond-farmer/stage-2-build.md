# Stage 2 — Build

**Question:** Can the agent build a pond through the public tool surface, and does that posting behave like a real capital investment (cash → asset → NAV) with sensible prerequisites?

**Answer (v2):** The action is real and settled, but the asset is still booked at half of capital, there are still no land/water/site prerequisites, and the rejection vocabulary still gives no enabling-tool hints. Nothing in the seven remediation passes changed the builder.

## Intended behavior (cite lat.md)

`lat.md/livestock-systems.md#Routine procedures` names `[[src/farmbench/engine/animal-enterprises.ts#buildFishPond]]` as one of the four bounded aquaculture steps. `lat.md/enterprise-economics.md#Enterprise economics#Diversified enterprises` notes that comparable capital enterprises (energy/digester) are recorded "as a structure (so NAV and forced-liquidation haircuts apply)." `lat.md/finance.md#Ledger` requires every money movement to be a balanced posting, and `lat.md/scoring.md#NAV and outcomes` defines the structure bucket and its 0.5 forced-liquidation haircut. `lat.md/state-model.md#Core and extensions` requires optional enterprises to be additive so pond-free runs stay byte-identical.

## What works now (current source)

`[[src/farmbench/engine/animal-enterprises.ts#buildFishPond]]` (`src/farmbench/engine/animal-enterprises.ts:152-205`) performs a genuine mutation:

- validates `acres` as finite and positive (`VALIDATION_ERROR` otherwise, `:158-160`);
- computes `capitalCents = Math.round(acres * POND_CAPITAL_CENTS_PER_ACRE)` (400,000¢/acre = $4,000/acre, `:161`);
- rejects `INSUFFICIENT_FUNDS` when cash is short (`:162-164`);
- posts a balanced ledger entry (`equipment` debit / `cash` credit) and recomputes `finance.cashCents` from `accountBalanceCents(ledger, 'cash')` (`:171-185`);
- appends a `structure` named "Fish pond" with `capacity = acres`, `capacityUnit: 'acres'`, `condition: 100`, and `resaleValueCents = round(capital * 0.5)` (`:186-196`);
- appends a `FishPondState` to the optional `extendedSystems.aquaculture.ponds` seam (`:197-202`), so farms that never build a pond are unchanged.

The tool wrapper `[[src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries]]` (order 149, `src/farmbench/tools/registry/crop-animal-expansion.ts:331-354`) maps `acres` via `numberArg(..., 'acres', 1)` and returns the engine code on failure.

The seam is structurally validated: `[[src/farmbench/engine/state/invariants-extra.ts#assertExpansionState]]` (`src/farmbench/engine/state/invariants-extra.ts:163-177`) caps pond count at `MAX_FISH_PONDS = 20` and checks pond acreage/fingerling types; that validator is imported into `[[src/farmbench/engine/state/invariants.ts#assertStateInvariants]]` (the single invariant hub in `lat.md/invariants.md#Invariant hub`).

NAV includes pond structures generically: `[[src/farmbench/engine/scoring.ts#collectRawSums]]` sums `structure.resaleValueCents` into the `structures` bucket (`src/farmbench/engine/scoring.ts:115-116`), so the pond is not invisible to scoring.

### Probe evidence (`seed: '1'`, 1 acre, day 1)

| Checkpoint | Value |
|---|---|
| Cash before / after | 10,000,000¢ → 9,600,000¢ |
| NAV before / after | 27,486,000¢ → 27,286,000¢ (−200,000¢) |
| Structure created | `{id:'POND-0-1', name:'Fish pond', capacity:1, capacityUnit:'acres', condition:100, resaleValueCents:200000}` |
| Pond seam | `[{id:'POND-0-1', acres:1, installedYearIndex:0, installedDay:1}]` |
| Tool result data | `{acres:1}` — **no `pondId`** |

The −200,000¢ NAV move is exactly the 50% resale haircut: 400,000¢ of cash becomes a 200,000¢ asset.

## What is broken or missing now (current source)

1. **No land/field requirement.** `buildFishPond(state, acres, clock)` (`src/farmbench/engine/animal-enterprises.ts:152-157`) never reads `state.fields`, never consumes or marks land, and never requires a `fieldId`. The prompt's "land/field requirement" expectation is unmet: a pond can be built on a farm with zero available fields, and building does not reduce plantable acreage. The tool schema accepts only `acres`.

2. **No water, power, siting, or season gate.** Unlike irrigation (`lat.md/land-water.md`) or protected structures, there is no check of water rights, power availability, frost/winter season, or drainage. A pond can be built on any day with no site constraints. There are no fish water-quality or feed tools anywhere in `src/`.

3. **The capital/NAV treatment is still punitive and inconsistent with intent.** Booking the structure at 50% of spend drops the agent's score by $2,000 per acre the instant it invests $4,000 (`src/farmbench/engine/animal-enterprises.ts:194`). Under forced liquidation the structure is halved again (`FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5`, `src/farmbench/engine/scoring.ts:252`), compounding the score penalty. Comparable diversified structures (`[[src/farmbench/engine/diversified-enterprises.ts]]`) use a 0.6 resale fraction and pair the asset with annual revenue streams; the pond has only a single negative-margin harvest.

4. **`MAX_FISH_PONDS` is enforced only by a global invariant.** The builder itself has no cap check (`src/farmbench/engine/animal-enterprises.ts:152-205`); a 21st pond would be created by the handler and then rejected at the invariant boundary (`src/farmbench/engine/state/invariants-extra.ts:163-166`) rather than with a clean domain code.

5. **No enabling-tool hints on rejection.** `INSUFFICIENT_FUNDS` and `VALIDATION_ERROR` carry no `enablingTool`/`redirect` (`src/farmbench/engine/animal-enterprises.ts:158-164`, `src/farmbench/tools/registry/crop-animal-expansion.ts:345-351`). A cash-short agent is not told about `borrow_operating_line` or `request_credit`, even though both are registered (contrast `lat.md/tool-domains.md#Work-order tools`, where `maybeActivateCropWorkOrder` names `activate_work_order`).

## Exact fixes

- Change the signature to `buildFishPond(state, fieldId, acres, clock)` and require an owned, non-energy field; mark it `aquacultureUse` so it leaves the crop surface (mirroring `field.energyUse` in `lat.md/enterprise-economics.md#Enterprise economics#Diversified enterprises`). Add `fieldId`/`field_id` to the `build_fish_pond` schema in `src/farmbench/tools/input-schema-fallbacks.json`.
- Book the structure at capital (or at a documented modest depreciation) for holding NAV, keeping 0.5 only for the forced-liquidation basis; add a scoring test that a build alone is NAV-neutral at opening (`src/farmbench/engine/scoring.ts#scoreFarmRun`).
- Enforce `MAX_FISH_PONDS` inside `buildFishPond`, returning `POND_LIMIT_REACHED`; add a water/power/season gate with explicit codes.
- Add `enablingTool: 'borrow_operating_line'` (or `request_credit`) to `INSUFFICIENT_FUNDS` results in both build and stock.
- Return `pondId` from the tool (also Stage 1).

**Severity:** High for the NAV/punitive capital treatment; Medium for the missing land/site gates and rejection hints. See [findings-and-fixes.md](findings-and-fixes.md) F1, F3, F5.
