# Stage 4: Installation — vertebrate-pest-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`install_wildlife_control`: control aliases, cash posting, active-control pruning, record caps, unique ids and dated expiry.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry / phase | Single `install_wildlife_control` entry, `field_work`, `M/A/E`, order 91.2 | source-verified |
| Aliases | `fieldId`/`field_id`, `controlId`/`control_id` | source-verified |
| Engine mutation | `installWildlifeControl` posts cash, prunes inactive controls, caps at `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` and stores dated expiry | source-verified |
| Unique ids | Control ids are derived from field/year/day/index with a high-water guard | source-verified |
| Result data | Handler returns `costCents` and `WILDLIFE_CONTROLS[controlId].targetIds` | source-verified |
| Guard paths | `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` | source-verified |
| Dispatcher | Phase lock and schema validation via `invokeToolCore` | source-verified |
| Invariants | Control records bounded by the invariant hub | source-verified |
| Ledger / NAV | One cash posting per install; no phantom charge on rejection | source-verified |

## Positive path

A valid, affordable control is installed once with a target list, a dated expiry and a single cash debit.

## Negative / guard path

A full set of still-active controls returns `RECORD_CAP_EXCEEDED` unchanged; stale controls are pruned before the cap check, so repeat seasons are possible.

## Exact source citations

- src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries (order 91.2)
- src/farmbench/engine/wildlife.ts#installWildlifeControl#MAX_WILDLIFE_CONTROLS_PER_FIELD#isWildlifeControlId
- src/farmbench/engine/ledger.ts#postLedgerEntry

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

None open at this stage.
