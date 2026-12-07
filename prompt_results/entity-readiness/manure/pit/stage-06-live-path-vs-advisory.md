# Stage 6 - Live path versus advisory (`pit`)

Setup: seed 42, current ruleset, "standard diversified farm", horizon 365.
Runtime **not re-probed**.

## Verdict: fully functional

`advanceManureStorageNight` is invoked from the Night finance composer and
mutates the pit balance, the overflow fine, the compost cure and the mass
ledger. The documented "uncalled" helpers now have live production callers.

## Evidence matrix

| Item | Source symbol (file:line) | Evidence |
| --- | --- | --- |
| Night composer import/call | `engine/finance-system.ts:53,198` | source-verified |
| Night pass | `advanceManureStorageNight` - `engine/manure-storage.ts:558-700` | source-verified |
| Freeboard helper | `manureStorageSafe` - `engine/waste-system.ts:406-422`; callers `manure-storage.ts:1155`, `tools/registry/manure.ts:612`, public exports | source-verified |
| Reconciliation helper | `manureReconciliation` - `engine/manure-storage.ts:446-465`; callers `:567`, `:708`, `tools/registry/manure-storage.ts:135` | source-verified |
| Cadence view | `mmpCadenceView` - `engine/manure-storage.ts:1233-1293`; callers `manureAlerts`, `tools/registry/manure-storage.ts:166`, `observe.ts:2833` | source-verified |
| Dead wrapper | `mmpOverduePenaltyCents` `:1296-1301` has no caller | source-verified |

## Trace

- Night runs after lending/consultation and before market rhythm in the fixed
  finance order (`finance-system.ts:171-205`); the pit fill, overflow fine,
  compost cure and `lastHerdKg` stamp all persist to `extendedSystems`.
- `manureStorageSafe` and `manureReconciliation` are *not* caller-less today:
  both are used by the pit Night pass, the spread path and the alert/status
  surface. The prompt's "appears to have no production callers" premise is
  stale.

## Defect evidenced here

- PIT-09 (Low): `mmpOverduePenaltyCents` is a re-export-only wrapper with no
  live caller; the real penalty is posted by `sweepMmpDeadlines`.
