# Mass conservation on haul and storage invariants

## Scope

`assertManureStorageState` (and the invariant hub) must reject any double-debit or
mass mint on haul, and hauling must not lose or conjure kilograms.

Prompt anchors: `lat.md/invariants.md#Sensing, water, waste, manure`,
`lat.md/environmental-systems.md#Manure storage and valorization`.

Source anchors:
- `src/farmbench/engine/manure-storage.ts:741` `haulManure`
- `src/farmbench/engine/manure-storage.ts:472` `drawManureFromStorage`
- `src/farmbench/engine/state/invariants-extra.ts:1500` `assertManureStorageState`
- `src/farmbench/engine/state/manure-invariants.ts:322` `assertManureStorageMassConservation`
- `src/farmbench/engine/state/invariants.ts:205-209` invariant hub registration

## Method

Fixed-seed runtime probe (`probes/probe-invariants-dispatcher.seed1.ts`):
1. A 100 kg pit at 50 kg with a matching ledger was left intact (control).
2. Two tampered copies were checked: level −10 kg (double-debit) and level +10 kg
   (mass mint), each against the same ledger.
3. A second pass exercised `haulManure` rejections and a full-level haul followed by a
   second haul on the emptied facility.
4. `probes/probe-pit-overflow.seed1.ts` hauled 1 kg from a real Night-filled pit and
   ran both invariants before and after.

## Observed results

| Check | Result |
|---|---|
| Intact state (state invariant + mass conservation) | passes |
| Double-debit 10 kg (`level − 10`, ledger unchanged) | rejected: `TypeError: manure storage mass is not conserved` |
| Mass mint 10 kg (`level + 10`, ledger unchanged) | rejected: `TypeError: manure storage mass is not conserved` |
| Haul 1 kg from filled pit | `OK`; `hauledKg` +1, level −1, state conserved |
| Haul 500 kg from a 50 kg pit | `INSUFFICIENT_INVENTORY` |
| Haul 0 kg | `VALIDATION_ERROR` |
| Haul from unknown facility | `NOT_FOUND` |
| Duplicate facility register | `ALREADY_CONTAINED` |
| Full-level haul (50 kg) then second 1 kg haul | second returns `INSUFFICIENT_INVENTORY` |

The hub wires both validators (`invariants.ts:205-209`), so the whole-state
`assertStateInvariants` path enforces conservation at every Night close.

## Gaps observed

- The mass check lives in `assertManureStorageMassConservation`, not inside
  `assertManureStorageState`; the prompt names the former symbol but the behaviour is
  present in the hub.
- `assertManureStorageMassConservation` returns early when `storage.massLedger` is
  `undefined` (`manure-invariants.ts:339`). A persisted/legacy state with facilities
  but no ledger skips conservation entirely (probe: `no-mass-ledger` was not rejected).
- Tolerance is `Math.abs(actual − expected) > 1` kg, so a sub-1 kg drift passes. The
  first probe tampered by exactly 1 kg (clamped) and was not rejected.

## Score effect

None directly: the invariant only throws on corrupted state. `haulManure` debits
`cash` by freight and, when selling, credits revenue and mints an already-settled
zero-book-value lot, so a hauled kilogram leaves the store once and cannot be sold
twice.

## Status

- Evidence class: `runtime-probed` (seed 1) + `source-verified`
- Outcome: **works as designed**; two low-severity hardening gaps recorded in
  [findings-and-fixes.md](findings-and-fixes.md).
