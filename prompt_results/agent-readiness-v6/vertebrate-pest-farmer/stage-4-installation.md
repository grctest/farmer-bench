# Stage 4: Installation — vertebrate-pest-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Single `install_wildlife_control` with aliases + `enforcePayback` | source-verified |
| Reachable | Cash, cap, seam, payback gate | source-verified |
| Executed | Dispatcher routes to real handler posting cash | source-verified |
| Effective | Active-control pruning, caps, unique ids, dated expiry | source-verified |
| Observable | Result discloses cost/id; `BELOW_ECONOMIC_THRESHOLD` code | source-verified |
| Settled | Double-entry ledger | source-verified |
| Repeatable | Unique ids; repeat installs bounded | source-verified |

## Trace (source-verified)

`installWildlifeControl` posts cash, prunes stale controls, enforces caps and unique ids, and can refuse below-threshold purchases through `wildlifeTreatmentDecision` when `enforcePayback` is set (M-62-2 closed).

## Positive path

A payback-positive install charges once and persists an active control.

## Negative / guard path

A below-threshold install is refused with a specific code and no charge.

## Exact source symbols

- `engine/wildlife.ts#installWildlifeControl#wildlifeTreatmentDecision`
- `tools/registry/wildlife.ts#install_wildlife_control`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.
