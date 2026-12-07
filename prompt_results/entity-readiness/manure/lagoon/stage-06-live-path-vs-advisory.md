# Stage 6 - Live path versus advisory (`lagoon`)

Setup: seed 42, current ruleset, "standard diversified farm", horizon 365.
Runtime **not re-probed**.

## Verdict: fully functional

`advanceManureStorageNight` is live from the Night finance composer, and the
lagoon's overflow fine is read from state (`MANURE_STORAGE_KINDS[facility.kind]`),
not from a constant in the Night pass.

## Evidence matrix

| Item | Source symbol (file:line) | Evidence |
| --- | --- | --- |
| Night composer import/call | `engine/finance-system.ts:53,198` | source-verified |
| Night pass | `advanceManureStorageNight` - `engine/manure-storage.ts:558-700` | source-verified |
| State-derived fine | `MANURE_STORAGE_KINDS[facility.kind].overflowFineCents` `:595` | source-verified |
| Freeboard helper | `manureStorageSafe` - `engine/waste-system.ts:406-422`; callers `manure-storage.ts:1155`, `tools/registry/manure.ts:612` | source-verified |
| Reconciliation helper | `manureReconciliation` - `engine/manure-storage.ts:446-465`; callers `:567`, `:708`, status tool | source-verified |
| Cadence view | `mmpCadenceView` `:1233-1293`; callers `manureAlerts`, status tool, `observe.ts:2833` | source-verified |
| Dead wrapper | `mmpOverduePenaltyCents` `:1296-1301` has no caller | source-verified |

## Trace

- Night runs in the fixed finance order (`finance-system.ts:171-205`); fill,
  overflow fine, compost cure and `lastHerdKg` persist to `extendedSystems`.
- The "uncalled helper" premise is stale: `manureStorageSafe` and
  `manureReconciliation` both have live production callers.

## Defect evidenced here

- LAG-09 (Low): `mmpOverduePenaltyCents` is an uncalled wrapper.
