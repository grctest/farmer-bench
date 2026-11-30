# Stage 06 — Live path versus advisory — FSA ARC/PLC

**Stage verdict:** PASS (source-verified)

`crpEnrollmentEffects` has a live caller despite the prompt's stale-doc claim; FSA payment uses `postFsaArcPlc` directly.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| CRP helper caller | `tools/registry/leases.ts:1739` | source-verified | PASS — live, prompt claim false. |
| FSA settlement | `engine/finance/lending-night.ts:127` | source-verified | PASS — postFsaArcPlc. |
| allocateExtendedPrograms | `lat.md/information-programs.md` | source-verified | PASS — documented advisory boundary. |

## Complete trace

1. Public tools: `enroll_crp` (live parcel path), `apply_grant` (FSA election).
2. Handler: leases tool calls `crpEnrollmentEffects` for disclosure.
3. Engine: FSA payment does not route through `allocateExtendedPrograms`.
4. Night: CRP rental via transfers-night, FSA via lending-night.
5. Observation: readouts derive from the same calibrated tables.
6. Ledger: separate once markers per program.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **live path advisory**, the current source is partially functional: `engine/programs.ts#fsaElectionDayFor/#postFsaArcPlc`, `engine/fsa.ts`, `engine/tax.ts#applyTaxElection/#recordedTaxElectionAssetClass`, `engine/finance/lending-night.ts:130`. The open item on this stage is EQ-01/EQ-02 (EQIP rate band and caller-declared practice cost remain open (family carry-over)) EB-01/EW-01 (No cross-program acre-year stacking gate (family carry-over)). No runtime provider or full test suite was run.
