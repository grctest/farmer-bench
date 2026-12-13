# Stage 11 - Ledger, NAV and settlement

**Stage question:** Do the Night water-ops pass, irrigation completion and repair tools charge integer litres and cents once, post nothing on denial, and contribute the right to NAV correctly?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Irrigation completion posts integer cents and records an event | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` (1670-1900); `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | confirmed |
| A burst or absent right fails the order without posting cash | `#applyIrrigateCompletion` (1692-1742) | source-verified | confirmed |
| Capacity/limit clamps are disclosed with a notice | `#applyIrrigateCompletion` (1760-1800) | source-verified | confirmed |
| Water right capital is a NAV asset | `src/farmbench/engine/scoring.ts#waterRightCapitalCents` (waterRights bucket 850, 938) | source-verified | confirmed |
| Water-ops Night resolves frost arms, stock water, pivot service and outlet settings | `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` (440+) | source-verified | confirmed |
| Purchase posts land debit and cash credit once | `src/farmbench/tools/registry/water.ts` (455-476) | source-verified | confirmed |

## Trace

`irrigate_field` → order → completion → clamp → soil water + event → energy ledger → cash. `manage_water_ops` → Night → frost/trough/pivot/outlet effects → notices. Right purchase → land asset + cash. NAV reads the water-right capital.

## Gaps

- None source-verified.
