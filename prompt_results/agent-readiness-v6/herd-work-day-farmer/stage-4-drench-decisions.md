# Stage 4: Drench decisions

## Verdict

**Partially functional.** Caller FEC fields are explicitly ignored in favor of a diagnostic-derived value; resistance is seeded and withdrawal is recorded.

## Public surface and trace

- **Public tool / action:** manage_herd_work action=drench with sessionId, product/product_id, optional fecEpg/daysSinceFec
- **Exact schema / aliases:** product aliases; fecEpg/fec_epg and daysSinceFec/days_since_fec accepted but reported in ignoredArgs.
- **Registration & availability predicate:** herdWorkToolEntries; operator gate.
- **Handler:** drench case (registry/herd-work.ts:176-222) -> derivedFec (:25) -> runDrenchDecision.
- **Engine mutation:** drenchEfficacy (livestock-husbandry.ts:865), resistance clamp, recordTreatment with 56 withdrawal ticks (herd-work.ts:367-375).
- **Scheduler / Night caller:** Resistance/withdrawal consumed at subsequent ticks and sale gate.
- **Persisted state & invariants:** extendedSystems.herdWork.drenchResistance/lastDrenchProduct; herd.treatments.
- **Observation / alert:** PRECONDITION_FAILED names enablingTool run_herd_diagnostic; ignoredArgs disclosed.
- **Ledger / NAV settlement:** Treatment recorded; costCents 0 for session, product cost via other paths.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | One entry (source-verified). |
| Reachable | Diagnostic prerequisite (source-verified). |
| Executed | Handler live (source-verified). |
| Effective | Efficacy/resistance/treatment mutate (source-verified). |
| Observable | ignoredArgs and enabling tool (source-verified). |
| Settled | Treatment persisted once (source-verified). |
| Repeatable | One-time completion (source-verified). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| derivedFec requires parasite programme or completed fec diagnostic | source-verified | tools/registry/herd-work.ts:25-76 |
| Caller FEC arguments ignored and disclosed | source-verified | tools/registry/herd-work.ts:180-190 |
| Product species mismatch rejected | source-verified | herd-work.ts:333-338 |
| Withdrawal ticks hard-coded 14*4=56 | source-verified | herd-work.ts:367 |

## Notes

No additional stage-specific notes.
