# Stage 6 — PPE, heat and safety

## Claim under audit

Are `PPE_PROFILES`, `usablePPEQuantity`, `ppeHazardFactor`, `buyPPE`, `heatInjuryFactor`, `LABOUR_FILING_IDS`, `fileLabourFiling` and `advanceLabourComplianceNight` live with real consequences, including for a flower cut?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `labour-compliance.ts#PPE_PROFILES:132-152` | source-verified | respirator/chemical gloves/goggles/hearing — no `cut_gloves` (F-05) |
| `labour-compliance.ts#usablePPEQuantity:162`, `#ppeHazardFactor:168` | source-verified | live hazard discount from stocked PPE |
| `labour-compliance.ts#buyPPE:441` | source-verified | real handler clears the gate |
| `safety-system.ts#heatInjuryFactor:73` | source-verified | nightly `tMaxC` heat factor |
| `labor-system.ts:218-220,335-360` | source-verified | `rollInjury` uses `safetyIncidentRate × ppeHazardFactor` |
| `labour-compliance.ts#LABOUR_FILING_IDS:20`, `#fileLabourFiling:234`, `#advanceLabourComplianceNight:342` | source-verified | filings live and advance at Night |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | buy PPE / file labour filing | compliance tools | PPE stock, filing markers, penalty | `advanceLabourComplianceNight` | `extendedSystems.labourCompliance` | notice/penalty visible | fee/penalty ledger | `labour-compliance.ts:234,342,441`; `labor-system.ts:218-220,335-360` | source-verified |

Safety is not cosmetic: an injury event uses hazard/PPE/heat factors and filings post penalties once. However no cut-resistant PPE profile or bloom-window heat gate is bound to a flower cut. **F-05 (Medium)**.

## Verdict

**Partially functional (source)** — generic safety live; cut-specific gate absent. Runtime not re-probed.

## Regression scenarios

Positive: a cutter without `cut_gloves` in dangerous heat is refused with an enabling tool (after F-05). Negative: PPE/heat change nothing for a cut; test must fail.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
