# Stage 12 — Profit, invariants and repeatability

Entity: **home place 40** (`home_place_40`). Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Not verifiable**. Stage-specific findings: F-08.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | assertStateInvariants validates parcel/soil/lease numerics | `engine/state/invariants.ts#assertStateInvariants` | source-verified | PASS |
| 2 | No history/zone ordering invariant | `engine/state/invariants*.ts` | source-verified | FAIL — F-08 |
| 3 | Second-season persistence of soil/history/zones/tenure is source-supported | `engine/field-history.ts#withFieldHistory; field-zones.ts; land-state.ts` | source-verified | PASS (source only) |
| 4 | Fixed-seed 365-day terminal state without harness faults | `n/a` | runtime-probed | NOT PROBED — operator prohibited dispatcher probe |
| 5 | Entity-level profit from source arithmetic | `engine/scoring.ts; parcel-transfers.ts` | source-verified | NOT ESTABLISHED — see economic result |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: end_day/advance_one_day and observe tools expose the season loop.
2. Schema: dry_run rejected where unsupported.
3. Availability: phase locks enforce the four-phase/365-day clock.
4. Handler: source-only audit; no handler invoked.
5. Engine mutation: none performed by this audit.
6. Scheduler/Night: lending-night.ts#128-129 and automation.ts#154 are live Night paths in source.
7. Observation: declared only; no observation captured.
8. Ledger/NAV: computeNav computes from state; no run executed.
9. Invariants: assertStateInvariants source-verified; no history/zone checks.

## Entity-specific notes
buy_land(home_place_40) -> ALREADY_HELD; sell_land -> VALIDATION_ERROR (not owned). home_yard is read by water-rights.ts#parcelSupportsIrrigation; shed/hopper are catalog-only labels.
Technical support is established from source; economic viability and terminal-state reachability are not verifiable without a permitted fixed-seed run.

## Stage findings

- **F-08** (Medium) — History helpers are caller-free and invariants do not guard history

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.
