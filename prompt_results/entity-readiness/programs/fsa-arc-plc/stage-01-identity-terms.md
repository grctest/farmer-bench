# Stage 01 — Identity and terms — FSA ARC/PLC

**Stage verdict:** PASS (source-verified)

`arc_plc` is a priced support program whose published constants are state-derived and exposed by `get_programs`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| AGI ceiling / payment limit | `engine/programs.ts#fsaEligibility:168` | source-verified | PASS — 90,000,000¢ / 12,500,000¢. |
| Base-acre factor | `engine/programs.ts#arcPaymentCents` | source-verified | PASS — 85%. |
| Published readout | `tools/registry/observe.ts:1290-1341` | source-verified | PASS — deadlines + enabling tools. |

## Complete trace

1. Public tool: `get_programs` (domain observe, phase `*`).
2. Registration: one read-only entry; no placeholder.
3. Availability: always reachable; no domain prerequisite.
4. Engine: constants are published code constants applied to persisted state.
5. Persistence: program applications and funds live in `programsState`.
6. Observation: readout discloses eligibility, deadlines and enabling tools.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **identity terms**, the current source is fully functional at the source-wiring level: `engine/programs.ts#fsaElectionDayFor/#postFsaArcPlc`, `engine/fsa.ts`, `engine/tax.ts#applyTaxElection/#recordedTaxElectionAssetClass`, `engine/finance/lending-night.ts:130`. The entity-level caveat (EQ-01/EQ-02 (EQIP rate band and caller-declared practice cost remain open (family carry-over)) EB-01/EW-01 (No cross-program acre-year stacking gate (family carry-over))) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
