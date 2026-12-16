# Mass conservation

Covers `lat.md/invariants.md#Sensing, water, waste, manure` (committed-artifact) against
source (source-verified).

## The invariant

`assertManureStorageMassConservation`
(`src/farmbench/engine/state/manure-invariants.ts`) is called by the invariant hub. It returns
early without a storage or mass-ledger seam, and otherwise requires facility levels to match
`filled − applied − hauled − windrow-fed − clamped` mass within 1 kg, with windrow feedstock
reconciled and collections under their caps.

## Single writers

- `advanceManureStorageNight` writes fill and clamp loss via `withMassDelta` and adjusts the
  pool once.
- `drawManureFromStorage` / `removeManureFromPool` are the shared withdrawal writers used by
  application, haul and compost.
- Haul quantities are whole kilograms so recorded mass, inventory lots and settlement agree,
  and a hauled lot is minted already settled at zero book value, so the bulk-sale tool cannot
  credit the same cash twice.

## Observed outcome

A double debit or a mass mint on haul is rejected at the next invariant sweep. The mass
ledger is part of persisted state, so a replay cannot launder it.
