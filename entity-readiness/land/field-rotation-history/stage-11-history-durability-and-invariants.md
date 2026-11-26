# Stage 11 — History durability and invariants

Entity: **field history and rotation memory** (`field state`). Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Partially functional**. Stage-specific findings: F-08.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | mergeFieldZoneHistoriesToField keeps zone/field consistency | `engine/field-history.ts#mergeFieldZoneHistoriesToField` | source-verified | FAIL — no live caller |
| 2 | withFieldAndZoneHistory records one entry per harvest | `engine/field-history.ts#withFieldAndZoneHistory` | source-verified | FAIL — no live caller |
| 3 | assertStateInvariants rejects out-of-order or duplicate history | `engine/state/invariants*.ts` | source-verified | FAIL — no history check |
| 4 | History persists across a tick and year in field state | `engine/state/field-state.ts#fieldHistory` | source-verified | PASS (source only) |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: verify-run and state-invariants tooling exposed.
2. Schema: verification tools are read-only.
3. Availability: assertStateInvariants runs on tick/snapshot boundaries.
4. Handler: no history-repair handler exists.
5. Engine mutation: none during verification.
6. Scheduler/Night: invariant checks in tick.ts/scheduler.
7. Observation: history visible in get_field_status.
8. Ledger/NAV: history changes yield, not a direct ledger line.
9. Invariants: numeric/soil/lease checks present; history/zone checks absent (F-08).

## Entity-specific notes

Field-history note: No invariant rejects duplicated/out-of-order history (F-08).
Durability is supported by persistence, but the specific invariant and merge guards named in the prompt do not exist.

## Stage findings

- **F-08** (Medium) — History helpers are caller-free and invariants do not guard history

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.
