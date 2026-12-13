# Findings and fixes

Severity per shared contract. Every claim is **source-verified** unless marked.

## Resolved since prior audit

- **Prior F12-4 (barnCapacityLossHead counts machine sheds, Low): RESOLVED.**
  `barnCapacityLossHead` now filters only `structure.id === 'barn'`
  (`infrastructure-assets.ts:1174-1180`).
- **Prior F12-5 (stormDamagePct records only the latest event, Low): RESOLVED
  for structures and infrastructure assets.**
  `accumulatedStormDamagePct` is used at `infrastructure-assets.ts:1358`,
  `:1405` and `:1848`. Residual: the machine storm stamp still assigns
  `stormDamagePct: damagePct` (`:1515`) - a coupling path, noted as F5.
- **Prior F12-1 (High): STILL OPEN** as F1.
- **Prior F12-2 (Medium): STILL OPEN** as F2.
- **Prior F12-3 (Low): STILL OPEN** as F4.
- **Prior NEW-01 (Medium): STILL OPEN** as F3.

## Critical

None.

## High

### F1 - Protected-cultivation benefit ignores its structure's condition (prior F12-1)

- **Evidence:** source-verified.
- **Location:** `protectedYieldFactor` (`protected-cultivation.ts:127-132`) and
  `frostBufferC` (`:93-97`) read only `field.protectedStructure.kind`; storm
  damage lowers the paired `state.structures` row (`infrastructure-assets.ts`).
- **Why it matters:** a storm-damaged or failed greenhouse keeps its full yield
  multiplier and frost buffer while its NAV is written down. The benefit
  out-earns the marked asset.
- **Exact fix:** persist the installed structure id on the field seam (or pass
  `FarmState`), read that structure's condition, and scale the multiplier and
  buffer by `condition/100` (zero below `STRUCTURE_FAILED_CONDITION_PCT`).
- **Positive regression:** condition-100 greenhouse keeps 1.35x and its buffer.
- **Negative regression:** failed greenhouse grants no multiplier/buffer and
  the notice names `repair_structure`.

## Medium

### F2 - Protected-structure energy is silently skipped when cash is short (prior F12-2)

- **Evidence:** source-verified.
- **Location:** `advanceProtectedNight` (`protected-cultivation.ts:293-319`),
  early return at `:301`.
- **Why it matters:** no posting, no notice, no throttling; the structure still
  yields its multiplier that night. Expenses are understated and the condition
  is invisible.
- **Exact fix:** post a partial charge plus an uncovered obligation
  (`postUncoveredObligation` pattern), or throttle the protected benefit, and
  emit a notice with an enabling tool.
- **Positive regression:** solvent farm is charged once.
- **Negative regression:** insolvent farm records a payable or loses benefit,
  never free energy.

### F3 - Protected-structure cap is enforced only by an invariant (prior NEW-01)

- **Evidence:** source-verified.
- **Location:** `MAX_PROTECTED_STRUCTURES = 20` (`protected-cultivation.ts:59`);
  `buildProtectedStructure` (`:210-289`) has no cap check; the only other use is
  the invariant throw (`state/invariants-extra.ts:182`).
- **Why it matters:** the 21st paid build returns OK and then throws a
  `TypeError` at the next invariant sweep - a harness fault, not a coded refusal.
- **Exact fix:** check the cap before the ledger posting and return a registered
  code (e.g. `LIMIT_REACHED` with `limit`).
- **Positive regression:** 20th build succeeds and passes invariants.
- **Negative regression:** 21st build is refused with a code, no cash spent, and
  state still valid.

## Low

### F4 - Structure sale has no protected-cultivation occupancy check (prior F12-3)

- **Evidence:** source-verified.
- **Location:** `structureInUse` (`tools/registry/structures.ts:51-130`) checks
  perennial blocks, inventory, fuel delivery, housing, laid-up machines, energy
  sites and digesters, but not a standing crop under a protected structure;
  the sale then calls `clearProtectedStructureSeams`.
- **Why it matters:** a greenhouse with a growing crop can be sold, silently
  removing protection and climate from the crop mid-season.
- **Exact fix:** treat an occupied protected field as in-use (enabling
  `harvest`/`abandon`), or require acknowledgment.
- **Positive regression:** empty greenhouse sells normally.
- **Negative regression:** occupied greenhouse is refused without acknowledgment.

### F5 - Machine storm stamp is latest-event-only (residual of prior F12-5)

- **Evidence:** source-verified.
- **Location:** `infrastructure-assets.ts:1515` `stormDamagePct: damagePct` in
  `applyMachineStormDamage` (structures/assets use
  `accumulatedStormDamagePct`).
- **Why it matters:** observation understates cumulative weather history for a machine.
- **Exact fix:** use `accumulatedStormDamagePct` (bounded to `100 - condition`)
  for machines too.
- **Positive regression:** one storm shows its severity.
- **Negative regression:** two storms are not reported as one.

## Enhancement summary

| ID | Severity | Disposition |
|---|---|---|
| F1 | High | prior F12-1, still open |
| F2 | Medium | prior F12-2, still open |
| F3 | Medium | prior NEW-01, still open |
| F4 | Low | prior F12-3, still open |
| F5 | Low | residual of prior F12-5 |
