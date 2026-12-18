# Stage 2 — Establishment and block creation

**Verdict: fully functional.** Evidence class: `source-verified`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `establish_perennial_block`, order 146.6, domain `field_work`, phase `M/A/E`, closed schema with required alternatives for `fieldId`, `cropId` and `trainingSystem` (`tools/registry/perennial-blocks.ts:139–237`). |
| Reachable | Pass | No state prerequisite; reachable in any M/A/E phase with an empty field and cash ≥ cost. |
| Executed | Pass | `establishBlock` validate-then-post; owner-hour capacity gate (advisory if no wellbeing seam). |
| Effective | Pass | Persists block + priced structure + one ledger posting; cash derived from ledger. |
| Observable | Pass | Result carries `costCents`, `navAssetId`, optional `successorDiseasePressure`. |
| Settled | Pass | One balanced `equipment`/`cash` posting; `finance.cashCents = accountBalanceCents(ledger,'cash')`. |
| Repeatable | Pass | Re-establishment refused (`PRECONDITION_FAILED`); same-year harvest/removal stamp blocks replay. |

## Complete trace

- **Tool / schema:** `establish_perennial_block` accepts `fieldId`/`field_id`,
  `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system`, `dry_run`. `allOf` carries
  three `anyOf` required groups. `REQUIRED_TOOL_ARGS.establish_perennial_block`
  (`tools/registry.ts:588–592`) mirrors them for dispatch validation.
- **Handler:** `invoke` (201–236) resolves aliases, rejects unknown crop/system with
  `UNKNOWN_PRODUCT` and `validKinds`/`trainingSystems`, applies `perennialCapacityGate`
  (owner hours 4), calls `establishBlock`, and charges owner hours on success.
- **Engine mutation:** `establishBlock` (`engine/perennial-blocks.ts:398–509`):
  - unknown field → `UNKNOWN_FIELD`; existing block or same-year harvest/removal →
    `PRECONDITION_FAILED`; occupied field (fish pond, `cropStand`, `enterpriseUse`,
    `energyUse`) → `FIELD_OCCUPIED`; cash < `perennialBlockValueCents` → `INSUFFICIENT_FUNDS`.
  - writes `perennialBlock = { cropId, trainingSystem, establishedYearIndex: clock.yearIndex,
    establishedDay: clock.day, cropLoadPct: profile.targetCropLoadPct, yieldHistory: [] }`
    (449–465), optionally a successor disease stamp.
  - appends structure `PERENNIAL-<fieldId>` (`blockStructureId`, 274–276) with
    `condition: 100`, `capacity: round(field.acres)`, `resaleValueCents =
    perennialBlockValueCents` (480–487).
  - posts once: debit `equipment`, credit `cash`, memo `Perennial establishment: <label>`
    (467–479).
  - returns a new state with `fields`, `ledger`, `structures`, and cash derived from ledger.
  - Failure paths return before any post, so no state or cash mutation occurs; no explicit
    rollback is needed because validation precedes every mutation.
- **Cost identity:** `perennialBlockValueCents` (279–292) =
  `max(1, round(acres × establishmentCostCentsPerAcre × costFactor))`. For `open_center`
  costFactor is 1, so the prompt's `acres × establishmentCostCentsPerAcre` holds exactly;
  other systems scale by their published factor.
- **Scheduler/Night:** none. Paid care is synchronous; capacity is the owner-hour gate.
- **Ledger/NAV:** the structure enters `computeNav` through `state.structures`
  (`scoring.ts:790–796`). At establishment there is no `fullResaleValueCents` stamp, so
  `structureNavBasisCents` uses `resaleValueCents` — undepreciated full cost (430–437).
- **Invariants:** `invariants-extra.ts:530–546` checks the new block shape.
- **Evidence class:** source-verified for validation, posting and structure creation.
  No runtime probe of a real establishment call was performed.
