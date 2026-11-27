# Stage 5: Manage-markets route

## Claim under audit

Do `manage_markets action=bid` and `action=weight` exist and return real state?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Route | source-verified | `tools/registry/market-rhythm.ts:20-103` — single `manage_markets` entry with `enable`, `calendar`, `bid`, `weight`, `VALIDATION_ERROR` default. |
| Tool registry plumbing | source-verified | `TOOL_REGISTRY` asserts name uniqueness at module load (`tools/registry.ts:578-644`); `providerVisibleTools()` filters placeholders (`:736-738`); `exportToolSchemas()` emits closed schemas (`:802-834`); `availableToolsForState()` filters phase/availability/domain (`:714-733`). |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Route | `manage_markets(action='bid'\|'weight')` | one entry, no duplicate | read-only data; no mutation | none | unchanged | bid/advice payload | none | `tools/registry/market-rhythm.ts#marketRhythmToolEntries` | source-verified |

## Verdict

**Fully functional (route).** Both routes exist with validation source-verified; they are notice/read-only rather than state-mutating. No runtime probe.

## Findings raised by this stage

### CB-01 — High — Cash-bid and weight-class advice have no live sale consumer

`cashBidCents` and `weightClassAdvice` are defined only in `market-rhythm.ts:137-167` and are called only by `tools/registry/market-rhythm.ts:55-96` (`manage_markets action=bid/weight`), which returns read-only data with unchanged state. Repository search found no other caller, so no accepted bid ever becomes cash, a receivable or a standing change. The signal layer is advisory-only by construction.

**Fix:** Add an executable sale route that consumes a `signalRef` from `manage_markets action=bid` (or park a limit order at the quoted bid) and settle through `sellSpotLot`/`settleLimitOrdersNight`.

**Positive regression:** A `bid` signal followed by a sell action produces cash and a standing credit at the engine close.

**Negative regression:** A `bid` signal followed by any action leaves cash unchanged; test must fail after fix.

## Regression scenarios

Positive: both actions return `OK` with data. Negative: an unknown action returns `VALIDATION_ERROR`.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
