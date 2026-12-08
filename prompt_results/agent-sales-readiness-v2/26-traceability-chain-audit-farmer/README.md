# Traceability chain-audit farmer audit

**Entity:** lot lineage / custody records and chain audits as a sale-risk reducer.
**Lens:** complete lineage and custody reduce rejection and improve realized cash.
**Fixed evidence setup:** seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.

## Overall verdict

**Partially functional.**

> original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged). One High finding was invalidated because `record_chain_audit`/`get_chain_audit` are now registered; three new issues were found in the newly added remediation surface.

### Enhancement pass

Re-verified against current `src/farmbench` (no runtime probe): 3 confirmed (F-26-2..F-26-4), 0 corrected, 1 invalidated (F-26-1: tool now registered at `src/farmbench/tools/registry/foundation.ts:200-204,1107-1181`), 3 new (NEW-01..NEW-03). See [findings-and-fixes.md](./findings-and-fixes.md#enhancement-pass-summary).

- **Technical result:** `traceabilityComplete` is a real, fail-closed gate on several outlets (`src/farmbench/engine/food-safety.ts:382-405`; used at `src/farmbench/tools/livestock/registry-livestock-sales.ts:653-665`, `src/farmbench/engine/value-added-processing.ts:444`, `src/farmbench/engine/community.ts:398-411`). It also changes the residue draw: an untraceable lot gets 0.2 foreign-matter risk (`food-safety.ts:190-225`). But it is an *automatic* property of the lot's harvest origin, not something the agent earns by recording custody.
- **Technical gap:** the chain-audit layer is not agent-operable. `record_chain_audit` is advertised as an enabling tool (`community.ts:410,460`, `food-safety.ts:830`) but is **not registered**. `recordChainAudit` has exactly one caller, an internal value-added processing step (`value-added-processing.ts:834`). `chainAuditReport.traceable` gates only the honey neighbour outlet (`community.ts:398-411`) and feeds verification/conduct profiles, not crop sale price.
- **Economic result:** lineage affects rejection/probability at real outlets, but the "record custody → run chain audits → lower rejection → higher cash" loop the persona describes is not reachable through the public surface.

## Documents

| File | Content |
|---|---|
| [stage-1-2-orientation-and-record.md](./stage-1-2-orientation-and-record.md) | Stages 1–2: observation, `recordChainAudit` |
| [stage-3-4-completeness-and-report.md](./stage-3-4-completeness-and-report.md) | Stages 3–4: `traceabilityComplete`, `chainAuditReport` |
| [stage-5-6-residue-and-risk.md](./stage-5-6-residue-and-risk.md) | Stages 5–6: residue coupling, rejection/risk |
| [stage-7-8-remediation-and-evidence.md](./stage-7-8-remediation-and-evidence.md) | Stages 7–8: remediation, settlement evidence |
| [findings-and-fixes.md](./findings-and-fixes.md) | Severity-ranked findings |
| [verification.md](./verification.md) | Evidence, limits, queries |
