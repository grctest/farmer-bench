# Verification — field_entrance

## Audit posture

- **Date**: 2026-11-28. **Mode**: source-only; no `bun test`, no full check chain, no live model provider, no dispatcher probe (not authorized).
- **Seed / ruleset / opening scenario / horizon**: seed not fixed (no runtime run); ruleset: current source; opening scenario: one registered `{kind}` on a field; horizon 365 days (day 1-365, four phases).
- **Evidence labels used**: source-verified for every material claim below; committed-artifact only where noted; **runtime-probed: none**.
- **Scope**: the single `field_entrance` infrastructure asset; other assets, machines and crops only where a `field_entrance` action depends on them.

## What was verified

- Registry/export/availability path, handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants, re-derived from direct reads of current `src/farmbench/**` and `lat.md/`.
- Every named helper/constant was searched for live callers; absent or dead seams are reported as findings, not assumed present.
- Prior findings were re-checked against current source; none of the prior claims were accepted on date alone.

## Results

- **Overall verdict**: **Partially functional**.
- **Technical support**: partial — registration/inspection/night failure/repair/NAV live; storm damage, flood ids, drainage service and notice cadence defective.
- **Economics / repeatability**: not established — no fixed-seed dispatcher run authorized; source-derived gaps only.
- **Open findings**: ENT-01..ENT-05 (5 open).
- **Now-fixed / resolved this re-run**: none — every prior finding re-verified as still present.

## Notes and guardrails

- `field_entrance` kind and due day 180 confirmed in current source.
- Service derate for `field_entrance` is 0.8 (`infrastructure-service.ts:150-153`).
- Configured evidence labels: source-verified only; committed-artifact and runtime-probed not used.
- Guardrail: `extendedSystems.power.availabilityFactor` has no producer; not credited.
- Lat semantic search unavailable (no API key); grounding used direct reads and `lat locate`.
