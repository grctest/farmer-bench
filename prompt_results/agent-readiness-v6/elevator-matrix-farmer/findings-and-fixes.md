# Findings and fixes

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## P30-01 (Medium) — Unknown `dest` is silently treated as the top-ranked buyer

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/logistics.ts:847-851` in `getElevatorMatrix`.
- Why: `requested` is matched with `ranked.find(...) ?? ranked[0]`; when the caller names a nonexistent buyer, the matrix reports `dest` = top-ranked and `rankingBypassed: true` instead of rejecting. An agent that mistypes a destination believes it is pricing its chosen elevator, and `haul_load` later chooses a different `dest`, producing a mismatch between preview and execution.
- Exact fix: when `requested` is non-empty and not found in `ranked`, return `{ code: 'UNKNOWN_DEST', data: { dest: requested, available: ranked.map(o => o.buyerId) } }`.
- Regression scenario (positive): `get_elevator_matrix` with `dest: 'nope'` → `UNKNOWN_DEST` listing valid buyers.
- Regression scenario (negative): `dest` omitted → top-ranked chosen and `rankingBypassed: false`.
- Re-verified: `src/farmbench/tools/registry/logistics.ts:847-851` (source-verified; current owner unchanged).
- Fix assessment: Valid as written. Read-only tool, no other consumer; an empty `ranked` list should also return a specific code rather than `dest: null`.

## P30-02 (Low) — Design-doc references point at missing files

- Evidence class: source-verified.
- File/symbol: `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` named by the brief but absent.
- Why: the implementation map cannot be consulted.
- Exact fix: regenerate those docs or repoint the brief.
- Regression scenario (positive): every referenced doc resolves.
- Regression scenario (negative): a missing doc is surfaced by the doc-link check.
- Re-verified: `lat.md/` still contains no `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` or `navigation.md` (source-verified; the index at `lat.md/lat.md` does not include them).

## New findings (enhancement pass)

### NEW-01 (Low) - Caller `moisturePct` is silently ignored when the lot carries moisture

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/logistics.ts:835-839` and `:882-885` in `getElevatorMatrix`.
- Why: moisture is always `lot?.moisturePct ?? typical`; a caller-supplied `moisturePct` is never used. The `ignoredArgs` echo is added only when `lot?.moisturePct === undefined`, so when the named lot has moisture the argument is dropped with no disclosure - the trust-boundary failure the `ignoredArgs` field exists to prevent.
- Exact fix: either honour caller `moisturePct` when no lot is named, or include `'moisturePct'` in `ignoredArgs` whenever `input['moisturePct']` is supplied and differs from the value used.
- Regression scenario (positive): `get_elevator_matrix` with a lot at 14% moisture and `moisturePct: 20` returns `moisturePct: 14` and `ignoredArgs: ['moisturePct']`.
- Regression scenario (negative): `moisturePct` omitted returns no `ignoredArgs`.

## Prior leads re-derived

- **V30-02 (Low), "no public ranking/summary tool exposes the elevator matrix": not reproducible.** `get_elevator_matrix` (`logistics.ts:796-930`) ranks destinations, prints per-buyer remaining capacity, the chosen buyer's realized price, queue wait/idle cost and settlement ticket lines.
- **V30-01, reputation-priced settlement:** confirmed live (`elevatorSettlementWithReputation` `elevator.ts:1357`).

## Enhancement pass summary

- P30-01 - Confirmed (source-verified, `logistics.ts:847-851`); fix valid as written.
- P30-02 - Confirmed (source-verified; the four `lat.md/` docs remain absent).
- Prior lead V30-02 - Invalidated: `get_elevator_matrix` is a real public ranking/summary tool (`logistics.ts:796-930`).
- Prior lead V30-01 - Confirmed resolved (`elevatorSettlementWithReputation`, `elevator.ts:1357`).
- NEW-01 - New Low finding (caller `moisturePct` silently ignored).
- Not re-checked: seed-42 365-day economics, multi-party queue timing, minified fallback schema rows (runtime not re-probed).
