# Stage 05 — Night posting and once-only settlement — FSA ARC/PLC

**Stage verdict:** PASS (source-verified)

`postFsaArcPlc` runs at Night and pays at most once per year with a duplicate-claim rejection code.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Night caller | `engine/finance/lending-night.ts:127` | source-verified | PASS — postFsaArcPlc in night pass. |
| Once guard | `engine/programs.ts:1219-1250` | source-verified | PASS — fsa_paid:<year> marker. |
| Duplicate claim | `engine/programs.ts:1223` | source-verified | PASS — repeat returns without posting. |
| Doc closure | `engine/programs.ts:1284-1300` | source-verified | PASS — withhold until closed. |

## Complete trace

1. Public tool: none at payment time; the Night system owns settlement.
2. Scheduler/Night: `runNight` → `finance/lending-night.ts#postFsaArcPlc`.
3. Engine: guarded by year payment marker and crop election key.
4. Persistence: once marker stored in `programsState.applications`/funds.
5. Observation: `get_programs` shows payment state; alerts disclose the next enabling tool.
6. Ledger: cash/receivable posted once; balance asserted.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **night posting**, the current source is partially functional: `engine/programs.ts#fsaElectionDayFor/#postFsaArcPlc`, `engine/fsa.ts`, `engine/tax.ts#applyTaxElection/#recordedTaxElectionAssetClass`, `engine/finance/lending-night.ts:130`. The open item on this stage is EQ-01/EQ-02 (EQIP rate band and caller-declared practice cost remain open (family carry-over)) EB-01/EW-01 (No cross-program acre-year stacking gate (family carry-over)). No runtime provider or full test suite was run.
