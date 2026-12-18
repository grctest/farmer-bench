# Id-uniqueness farmer — agent-readiness audit

**Lens:** uniqueness across the twelve id collections plus machine/operator ids holds even after sell/re-buy pivots that reuse array lengths.
**Persona:** an AI agent playing a full 365-day season through tool calls on a fixed seed, selling livestock and machines and then re-buying them, with id sets snapshotted at validated ticks.

**Verdict: READY-WITH-GAPS.** The fail-fast half of the slice works: the invariant hub checks every id list it knows about, the dispatcher re-runs the full hub after every state-changing tool call, and the Night tick validates before committing. The allocation half is inconsistent: a handful of families use persisted high-water marks (work orders, credit disbursements, colonies, herds, mixing-pad spills, housing, ledger), while a long tail still mints ids from `array.length + 1` over arrays that shrink on settlement. A sell/re-buy pivot can therefore re-mint a live id (caught as an invariant rejection) or re-mint an id whose old referent is gone from state (silently aliased). No Critical finding was confirmed statically; the failures are functional blockers and evidence aliasing, not cash minting.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | The branded twelve-prefix scheme is mostly a naming convention; the hub is the real uniqueness authority. |
| 2 | Baseline snapshot | [02-baseline-snapshot.md](02-baseline-snapshot.md) | Opening ids are `F-001`, `H-001`, `L-001..004`, catalog-named machines/structures/parcels; no high-water marks exist yet. |
| 3 | Sell pivot | [03-sell-pivot.md](03-sell-pivot.md) | Sales remove herds, machines, scheduled rows and land fields; persisted references to those ids survive. |
| 4 | Re-buy pivot | [04-re-buy-pivot.md](04-re-buy-pivot.md) | Herd/colony/work-order allocators are pivot-safe; scheduled, lot and field families are not. |
| 5 | Notice path | [05-notice-path.md](05-notice-path.md) | `uniqueNoticeId` dedupes only the live list; `stableNoticeId` has no emitter caller and the tick check is flag-gated and synthetic. |
| 6 | Cross-collection check | [06-cross-collection-check.md](06-cross-collection-check.md) | The hub compares within lists, never across them, and never against a retirement log. |
| 7 | Per-tick invariant | [07-per-tick-invariant.md](07-per-tick-invariant.md) | Same-state duplicates fail fast as `VALIDATION_ERROR`/`INVARIANT_VIOLATION`; Night-system throws become harness errors. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No committed fixed-seed pivot probe or id-set snapshot exists; recycled ids are not recorded at settlement. |

Full ranked list: [findings-and-fixes.md](findings-and-fixes.md).

## Findings by severity

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | — |
| High | 3 | F1, F2, F3 |
| Medium | 4 | F4, F5, F6, F7 |
| Low | 3 | F8, F9, F10 |

## Evidence labels

- **source-verified** — read in this checkout (`src/` and `lat.md/`); every finding below is source-verified.
- **committed-artifact** — a checked-in doc, baseline or test source read for context.
- **runtime-probed** — none. Per the runner brief, no test, benchmark or long season simulation was run and no `--seed 1` probe was executed. Where the prompt asks for a probe, each stage document gives the static file/symbol live-caller chain instead.
- **historical** — prior-run report claims, retained only where re-verified.

## Reading scope

The audit followed the prompt's scope: the root `README.md` and the non-test `lat.md` documents (no `plans/`, `deferred/`, `lat.md/tests/` or `lat.md/.cache/`), then the source files they name.
