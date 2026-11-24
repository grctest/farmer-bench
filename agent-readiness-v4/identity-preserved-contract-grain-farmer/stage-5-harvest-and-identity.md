# Stage 5 — Harvest and identity (v4)

## Intended behavior

`prompts/25-identity-preserved-contract-grain-farmer.md` §3.5 asks for `harvest_field`, `maltingBarleyQuality`, `cleanoutHoursRequired`, `offTypeToleranceMet`, `refugeComplianceMet`, `stewardshipAudit` and a saved-trait-seed block.

## Current state

**Works (source-verified, runtime not re-probed).** Harvest quality/grade reaches sale cash (F-11). `sample_lot` derives identity from state (`src/farmbench/tools/registry/markets-specialty.ts:201-283`) and persisted gates override caller data at settlement (F-07). `stewardshipAudit` and the saved-seed fine are decisive (F-15). The new `enablingTool`/spec hints on rejection are present (F-16).

**Broken/missing.** N-01 (changed symptom): the synthesized 50 m isolation default is gone (`markets-specialty.ts:243-263`), but no public tool writes `isolationDistanceM`, while `specialtyIdentityGates` requires it whenever `isolation_record` is a programme document (`src/farmbench/engine/specialty-contracts.ts:637-646`, documents at `:457-530`). A compliant lot with filed paperwork but no recorded distance now fails the gate instead of passing by construction. N-02's vacuous cleanout pass also lives on this seam.

## Fix

Add a `record_isolation` tool writing a real field/lot distance; keep absence failing closed. Exact fix in `findings-and-fixes.md`.

## Verdict

Identity sampling is state-derived and decisive; isolation evidence is the one gate that now blocks a compliant agent.
