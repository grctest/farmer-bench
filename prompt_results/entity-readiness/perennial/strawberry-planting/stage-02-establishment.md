# Stage 2 — Establishment and block creation

## Scope

Trace `establishBlock`: empty field, valid training system, cash ≥
`acres × establishmentCostCentsPerAcre`, a `perennialBlock` with
`establishedYearIndex`, `establishedDay`, `cropLoadPct = targetCropLoadPct`
and empty yield history, plus a structure `PERENNIAL-<fieldId>` at condition
100 with resale `perennialBlockValueCents`. Verify the `equipment`/`cash`
ledger posts once and a failed establishment rolls back.

## Design intent (docs)

`lat.md/crops.md` L146–150: `establishBlock` establishes a priced block with a
training system; established blocks contribute to NAV and can be removed to
release capital. `lat.md/scoring.md` L19–23: structures are priced through
`fullResaleValueCents` / recorded resale. `lat.md/invariants.md` L23: the
crop/animal-care pass validates the inline block.

## Trace

- **Tool surface:** `establish_perennial_block` (order 146.6, domain
  `field_work`, phase `M/A/E`), handler `invoke` at
  `src/farmbench/tools/registry/perennial-blocks.ts` L205–240.
- **Availability predicate:** no `available`/`prerequisite`;
  `availableToolsForState` (`tools/registry.ts` L1092) admits it in
  morning/afternoon/evening; `isAgentAdmitted` true.
- **Exact schema:** closed object (`additionalProperties: false`) with
  `fieldId`/`field_id`, `cropId`/`crop`/`crop_id`,
  `trainingSystem`/`training_system`, `dry_run`; `allOf` requires one of each
  alias group. The handler first rejects unknown crop/training with
  `UNKNOWN_PRODUCT` (L212–226).
- **Handler → engine:** handler calls `establishBlock(state, fieldId, cropId,
  trainingSystem, state.clock)` (`engine/perennial-blocks.ts` L397–509).
- **Engine checks / mutation:**
  - `UNKNOWN_FIELD` if missing; `UNKNOWN_PRODUCT` if profile/system invalid.
  - `PRECONDITION_FAILED` if a block exists, or if
    `lastPerennialHarvestYearIndex` / `lastPerennialRemovalYearIndex` equals the
    current year (L407–415).
  - `FIELD_OCCUPIED` if fish pond, `cropStand`, `enterpriseUse` or `energyUse`
    is present (L416–430).
  - `INSUFFICIENT_FUNDS` if `state.finance.cashCents <
    perennialBlockValueCents(field, cropId, trainingSystem)` (L431–434).
  - Sets `perennialBlock` with `cropId`, `trainingSystem`,
    `establishedYearIndex: clock.yearIndex`, `establishedDay: clock.day`,
    `cropLoadPct: profile.targetCropLoadPct` (75 for strawberry),
    `yieldHistory: []` (L444–463); optional `diseasePressurePct` from a
    replant successor.
  - Posts one ledger entry: `equipment` debit / `cash` credit of `costCents`
    (L467–479), then sets `finance.cashCents` from the ledger.
  - Appends a structure `{ id: PERENNIAL-<fieldId>, condition: 100,
    resaleValueCents: perennialBlockValueCents(...) }` (`blockStructureId` L273;
    cost helper L278–292).
- **Rollback on failure:** every failure branch returns `{ ok: false, code }`
  without touching state; the handler returns `{ state, code }` (the original
  state) for `result.ok === false` (registry L231–239).
- **Owner hours:** `perennialCapacityGate` / `chargePerennialHours` charge 4
  owner hours on success when `extendedSystems.wellbeing` exists (registry
  L33–113); the handler discloses the gate state.
- **Persisted state and invariants:** `PerennialBlockState` in
  `state/field-state.ts` L302–313; module augmentation adds
  `lastPruneSeasonStartYear`, `diseasePressurePct`, `frostInjuryPct`; checked in
  `invariants-extra.ts#assertCropAnimalCareState` L582–598.
- **Observation / alert:** `perennialBlockView` (L1523) exposes `ageYears`,
  `netBookValueCents`, `structureValueCents`, `yearsToBearing`,
  `bearsWithinHorizon`; `buildObservation` attaches it via
  `fieldDecisionProjection` (`observe.ts` L6153); `perennialPaybackAlerts`
  (`observe-alerts.ts` L1343) reports horizon/payback.
- **Ledger / NAV settlement:** `equipment` −cost, `cash` +cost (balanced, no
  P&L); the new structure adds `resaleValueCents` to `computeNav`'s
  `structures` bucket (`scoring.ts` L884–889) undepreciated.

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Tool registered once, phase M/A/E | registry L144, registry.ts L160 | source-verified |
| Closed schema with crop/training aliases | registry L160–226 | source-verified |
| Unknown crop/training refused `UNKNOWN_PRODUCT` | registry L212–226 | source-verified |
| Occupied field refused `FIELD_OCCUPIED` | `establishBlock` L416–430 | source-verified |
| Insufficient cash refused before mutation | L431–434 | source-verified |
| Block fields set to published values | L444–463 | source-verified |
| `equipment`/`cash` ledger posts once | L467–479 | source-verified |
| Structure `PERENNIAL-<fieldId>` at 100, resale = cost | L480–492; L273; L278–292 | source-verified |
| Failure returns original state (rollback) | handler L231–239 | source-verified |
| Structure enters NAV | `scoring.ts` L884–889, L1141 | source-verified |

## Gate checklist

- Exposed: PASS.
- Reachable: PASS in code; **economically gated** on the canonical opening
  (40 acres × 600,000 = 24,000,000¢; 15,000,000¢ liquidity) — see
  [findings-and-fixes.md](findings-and-fixes.md) F-09.
- Executed: PASS — synchronous state mutation, single ledger posting.
- Effective: PASS — persisted block + structure; no caller-forged values.
- Observable: PASS — status/view reporting.
- Settled/durable: PASS — NAV structure survives; ledger balanced.

## Outcome

**Functional** (economically gated). Finding F-09 (economic reachability on the
canonical opening). Evidence class: `source-verified`. Runtime: not re-probed.

