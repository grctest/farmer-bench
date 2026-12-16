# Findings and fixes — unreported-movement farmer

Source-verified; none runtime-probed.

## M-1 (Medium) — the evasion path reports success and a certificate id

- **Where:** `issueMovementCertificate` (`src/farmbench/engine/livestock-movements.ts:257`,
  evasion branch returning around `:350`).
- **What:** the evasion branch returns `allowed: true`, `standstill: false`,
  `reason: null` and a non-null `certificateId`, i.e. the same shape as a lawful movement
  except for `evasion: { pathogen }`. A caller that checks only `allowed`/`certificateId`
  will treat the evading move as a clean certificate. The marker is persisted, so the sale
  gate can price it later, but the immediate result is misleading.
- **Fix:** return `allowed: false` with a distinct code such as `EVASION_RECORDED` (or keep
  `allowed: true` but set `standstill: true`, `certificateId: null` and a
  `evasionCertificateId` field). Update the tool handler and tests that read
  `allowed`/`certificateId`.
- **Why it matters:** the test asks that an evasion not produce "a clean movement
  certificate"; today it produces a certificate id with a marker only.

## M-2 (Low) — no invariant rejects a movement row that evades a standstill

- **Where:** `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`);
  `invariants-livestock.ts`.
- **What:** the marker is validated as part of herd shape only loosely; there is no rule
  that a movement carrying an evasion note must have a matching marker and a priced fine
  record, nor that a herd with a live standstill has no `transfer` movement after the order
  day other than an evasion row.
- **Fix:** add a livestock invariant: for each evasion-noted movement, `evasionMarker`
  exists with the same movement id; and no non-evasion transfer exists between standstill
  start and clearance.

## Confirmed-strong behaviours

- `unreported` is limited to avian HPAI, respects treatment withdrawal, and persists a
  marker.
- Seven caller clear flags are ignored and echoed in `ignoredArgs`.
- The 30-day standstill and the control-zone radius are state-owned and refuse the sale.
- The evasion fine is posted once and no indemnity follows from an evasion.
