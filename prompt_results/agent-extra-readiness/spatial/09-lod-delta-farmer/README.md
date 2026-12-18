# LOD-delta farmer — agent-readiness audit

**Lens:** LOD coarsening is bounded, warned, and keeps dirty-chunk deltas replayable.
**Persona:** an AI agent playing a full 365-day season (`--seed 1`) through the public tool
surface, trying to size a grid past `DEFAULT_MAX_GRID_MB`, verify the `1 → 5 → 10` ladder,
read the downgrade in its own briefing, and replay dirty-chunk deltas from a delayed point.
No variety chasing, grain trading or livestock — bounded/warned/replayable coarsening is the
whole edge. No live model provider was invoked.

## Verdict: NOT READY (two High gaps block the promised edge)

The engine layer is real and deterministic: `decideLOD` walks a fixed downgrade-only ladder
with a non-null warning, `encodeDelta`/`decodeDelta` are sorted, checksummed and wall-clock-free,
and the codec is on the live persistence/replay path. But the narrow slice does **not** work
end-to-end through the public tool surface on a shipped seed:

1. **Unreachable (H1):** the memory guard is never tripped in a shipped run. `maxGridMB` is an
   internal function option (default 256 MB), not a run-config, CLI or tool field; the only
   production caller passes only `world`. The 1 m grid for every shipped field is far below
   the cap, so the agent can never size a grid past the cap and never sees a downgrade.
2. **Unwarned in practice (H2):** `GRID_LOD_DOWNGRADE` is a *passive* notice — it is absent from
   `NOTICE_TOOL_BY_CODE`, `buildObservation` has no grid/LOD field, and passive notices only fill
   leftover room under the 100-notice observation cap and the 25-notice prompt cap. The warning
   is not guaranteed to reach the agent's morning briefing; `get_grid_status` is the only
   reliable read and must be called proactively.
3. **Replay masked (M2):** the persisted record carries full base rasters *plus* deltas, and
   replay restores the exact base before overlaying the same values, so bit-identity is real
   but cannot prove the delta carried state. `computeDirtyChunks` is test/bench-only (M1).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `cellM` is observable via `get_grid_status`; the warning is not in `buildObservation`. |
| 2 | Memory estimate | [02-memory-estimate.md](02-memory-estimate.md) | Formula correct and inputs bounded, but the cap is not agent-drivable. |
| 3 | Bounded coarsening | [03-bounded-coarsening.md](03-bounded-coarsening.md) | 1→5→10 only, degraded always warns — but the ladder is never walked on seed 1. |
| 4 | Warning reach | [04-warning-reach.md](04-warning-reach.md) | `lodBriefingWarning` has no independent caller; notice is passive and droppable. |
| 5 | Dirty chunks | [05-dirty-chunks.md](05-dirty-chunks.md) | `computeDirtyChunks` is sorted/complete but test-only; live truth is `DirtyChunks`. |
| 6 | Delta determinism | [06-delta-determinism.md](06-delta-determinism.md) | Sorted bytes, FNV checksum + checksumV2, no wall clock; live on replay. |
| 7 | Round-trip | [07-round-trip.md](07-round-trip.md) | Bit-identical overlay, but masked by full base rasters. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No validity gate or season artifact proves the edge; helpers are advisory at the agent seam. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact
file/symbol fixes, including the "Resolved since prior audit" reconciliation.

## Method and evidence labels

- **source-verified** — read directly in this checkout, with file/symbol and live-caller chains.
- **committed-artifact** — a checked-in doc/spec used as a historical lead only.
- **runtime-probed** — none. Per operator constraint, **no tests or test commands were run** and
  the fixed-seed `--seed 1` dispatcher probe was **skipped**; runtime behaviour was not re-probed.
  Every finding therefore cites a file/symbol pair with its live-caller chain, not a probe result.
- **historical** — the prior report in this same folder was treated as a lead only; all five of
  its items are re-confirmed in current source (see the reconciliation in findings-and-fixes.md).

Docs read (non-test `lat.md/*.md` plus root `README.md`), with focus on `spatial-internals.md`,
`spatial-realism.md`, `simulation.md`, `tool-domains.md`, `tool-plumbing.md`,
`persistence-formats.md`, `providers.md`, `validity.md`, `design-decisions.md` and
`agent-memory.md`. The `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` trees were
excluded as instructed. `scripts/bench/*` and `tests/**` were read only as caller-evidence
(grep), never executed.
