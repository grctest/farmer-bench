# Stage 3 — Record and practice duties (`welfare_certified`)

**Verdict: Partially functional.** Records gate the premium and audits are seeded; welfare records never move processor standing because `recordWelfareReputation` is uncalled; evidence-free calls post OK.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Record tool | `registry/certification.ts#log_certification_record:212-335` | source-verified | dated field/herd evidence |
| One-record gate | `certifications.ts#certificationRecordsComplete:443-474` | source-verified | ≥1 dated record per certified year |
| Processor standing seam | `reputation.ts#recordWelfareReputation:325-336` | source-verified | defined; grep shows **no callers** (CER-10, High) |
| Standing actually read | `tools/registry/markets.ts:1268,1345` | source-verified | `getBuyerStanding` applies standing multiplier; not driven by welfare records |
| Evidence-free OK | `certification.ts:254-263,294-326` | source-verified | counter +1, no record, code `OK` (CER-05) |

## Complete trace

`log_certification_record` → `recordCertificationPractice` → `certificationRecordsComplete` → sale resolver. The advertised `recordWelfareReputation → processor standing` link has no live caller; only `recordProcessorStanding` callers (`reputation.ts:331/333` internal, `programs.ts:990`) exist. No runtime probe.
