# Stage 4: Installation — vertebrate-pest-farmer

## Stage verdict

Fully functional (source-verified).

## Scope

`install_wildlife_control`: control aliases, cash posting, active-control pruning, record caps, unique ids, dated expiry, optional payback gate.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Single `install_wildlife_control` entry, phase `M/A/E` | source-verified |
| Schema | `controlId`/`control_id`; `enforcePayback` option | source-verified |
| Reachable | Cash `>= costCents` | source-verified |
| Executed | `installWildlifeControl` prunes stale controls, checks duplicate/cap/funds | source-verified |
| Effective | Appends bounded dated record with unique `WC-*` id; cost `acres * costCentsPerAcre`; payback gate | source-verified |
| Observable | Installed controls and efficacy in status | source-verified |
| Settled | Cash debit/ledger | source-verified |
| Repeatable | Re-install after expiry; duplicate active control refused | source-verified |

## Positive path

A funded, non-duplicate installation posts cost and creates a decaying control that suppresses damage.

## Negative / guard path

`UNKNOWN_PRODUCT`, `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `BELOW_ECONOMIC_THRESHOLD` return unchanged state.

## Exact source citations

- src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries (install_wildlife_control)
- src/farmbench/engine/wildlife.ts#installWildlifeControl#controlEfficacy#MAX_WILDLIFE_CONTROLS_PER_FIELD

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
