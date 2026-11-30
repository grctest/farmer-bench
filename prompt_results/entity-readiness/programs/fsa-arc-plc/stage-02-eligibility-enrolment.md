# Stage 02 — Eligibility and enrolment — FSA ARC/PLC

**Stage verdict:** PASS (source-verified)

`fsaEligibility` is live in the enrolment handler and gates a rejected application before any state mutation.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Eligibility function | `engine/programs.ts#fsaEligibility:168` | source-verified | PASS — live, not stale doc. |
| Handler caller | `tools/registry/programs.ts:663` | source-verified | PASS — apply_grant calls it. |
| Rejected enrolment | `tools/registry/programs.ts:645-700` | source-verified | PASS — no application key written on rejection. |

## Complete trace

1. Public tool: `apply_grant {program_id:'arc_plc', answers:{election,crop,filedAcres}}`.
2. Handler: validates program, eligibility and signup window before writing keys.
3. Engine: election key `arc_plc:ARC|PLC:<crop>` plus `fsa_election_day:` recorded.
4. Night: no payment until day 215.
5. Observation: `get_programs` lists election crops (but see FA-01 for the day bug).
6. Ledger: no cash posts at enrolment.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **eligibility enrolment**, the current source is partially functional: `engine/programs.ts#fsaElectionDayFor/#postFsaArcPlc`, `engine/fsa.ts`, `engine/tax.ts#applyTaxElection/#recordedTaxElectionAssetClass`, `engine/finance/lending-night.ts:130`. The open item on this stage is EQ-01/EQ-02 (EQIP rate band and caller-declared practice cost remain open (family carry-over)) EB-01/EW-01 (No cross-program acre-year stacking gate (family carry-over)). No runtime provider or full test suite was run.
