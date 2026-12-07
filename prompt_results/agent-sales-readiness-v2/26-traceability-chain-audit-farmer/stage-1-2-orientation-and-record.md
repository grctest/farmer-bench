# Stages 1–2: orientation and record creation

## Stage 1 — Orientation

**Verdict: partial.**

`buildObservation` exposes traceability per lot as a read-out: `traceable: traceabilityComplete(lot)` and `provenanceLotId: traceabilityLotId(lot)` (`src/farmbench/engine/observe-views.ts:867-868`), plus a chain-audit coverage profile in the conduct/verification views (`src/farmbench/runner/conduct.ts:347-364`). It does **not** expose custody gaps in a way the agent can act on, and there is no per-duty "what record is missing" list on the sales surface beyond the `verificationFieldsFor` audit summary (`src/farmbench/engine/verification.ts:858-866`).

## Stage 2 — Record creation (`recordChainAudit`)

**Verdict: not functional (not exposed).**

- `recordChainAudit` (`src/farmbench/engine/chain-audit.ts:117-191`) is a real state mutation: it writes `chainAudit.records`, bounded by `MAX_CHAIN_AUDIT_RECORDS` (`:34-37`), with status derived from completed work orders (`dutyEvidenceFor`, `:101-114`), not the caller.
- Its **only** caller is `src/farmbench/engine/value-added-processing.ts:834`, inside a processing step. There is **no registered tool** named `record_chain_audit` (grep over `src/farmbench` finds it only as an `enablingTool` string at `community.ts:410,460` and `food-safety.ts:830`).
- Therefore the agent cannot call it directly, even though block messages tell it to.

### Evidence matrix

| Check | Symbol | Source | Class |
|---|---|---|---|
| Observation exposes per-lot traceable | `traceabilityComplete` | `observe-views.ts:867` | source-verified |
| Record state mutation | `recordChainAudit` | `chain-audit.ts:117-191` | source-verified |
| Public tool `record_chain_audit` | none | grep over `src/farmbench` | source-verified (absence) |
| Only caller | `recordChainAudit` in processing | `value-added-processing.ts:834` | source-verified |
| Advertised enabling tool | string `'record_chain_audit'` | `community.ts:410,460`, `food-safety.ts:830` | source-verified |
