# Findings and fixes

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## P30-01 (Medium) — Unknown `dest` is silently treated as the top-ranked buyer

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/logistics.ts:847-851` in `getElevatorMatrix`.
- Why: `requested` is matched with `ranked.find(...) ?? ranked[0]`; when the caller names a nonexistent buyer, the matrix reports `dest` = top-ranked and `rankingBypassed: true` instead of rejecting. An agent that mistypes a destination believes it is pricing its chosen elevator, and `haul_load` later chooses a different `dest`, producing a mismatch between preview and execution.
- Exact fix: when `requested` is non-empty and not found in `ranked`, return `{ code: 'UNKNOWN_DEST', data: { dest: requested, available: ranked.map(o => o.buyerId) } }`.
- Regression scenario (positive): `get_elevator_matrix` with `dest: 'nope'` → `UNKNOWN_DEST` listing valid buyers.
- Regression scenario (negative): `dest` omitted → top-ranked chosen and `rankingBypassed: false`.

## P30-02 (Low) — Design-doc references point at missing files

- Evidence class: source-verified.
- File/symbol: `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` named by the brief but absent.
- Why: the implementation map cannot be consulted.
- Exact fix: regenerate those docs or repoint the brief.
- Regression scenario (positive): every referenced doc resolves.
- Regression scenario (negative): a missing doc is surfaced by the doc-link check.

## Prior leads re-derived

- **V30-02 (Low), "no public ranking/summary tool exposes the elevator matrix": not reproducible.** `get_elevator_matrix` (`logistics.ts:796-930`) ranks destinations, prints per-buyer remaining capacity, the chosen buyer's realized price, queue wait/idle cost and settlement ticket lines.
- **V30-01, reputation-priced settlement:** confirmed live (`elevatorSettlementWithReputation` `elevator.ts:1357`).
