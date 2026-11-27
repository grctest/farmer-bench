# Stage 6: PPE, heat and safety

## Claim under audit

Verify PPE profiles, purchases, heat and labour filings have live handlers and consequences for a cutter.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `PPE_PROFILES` / `usablePPEQuantity` / `ppeHazardFactor` / `buyPPE` | source-verified | `labour-compliance.ts:132-152`, `tools/registry/compliance.ts:842`; hazard factor is live in `labor-system.ts:360` and injury draws at `:218-220`. |
| `heatInjuryFactor` / `safetyIncidentRate` | source-verified | `safety-system.ts:7-17,73-76`; nightly tMax read at `labor-system.ts:938`; not cosmetic. |
| `LABOUR_FILING_IDS` / `fileLabourFiling` / `advanceLabourComplianceNight` | source-verified | `labour-compliance.ts:20-24`, `registry/compliance.ts:811`, live Night caller in `labor-system.ts`. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization); all runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Safety | `buy_ppe`, `file_labour_compliance` | single registry entries | `buyPPE` posts ledger; `fileLabourFiling` persists filing; `rollInjury` uses rate×heat | labor-system Night | PPE/filing seams and injuries persist | notices with enabling tools | PPE/filing ledger posting | `labour-compliance.ts#PPE_PROFILES`, `safety-system.ts#heatInjuryFactor` | source-verified |

## Verdict

**Partially functional (safety).** PPE/heat/filing mechanics are live source-verified, but no cut-specific PPE requirement or bloom-window heat gate is bound to a flower cut. No runtime probe.

## Findings raised by this stage

### F-05 — Medium — PPE and heat safety are live but not flower-cut specific

`PPE_PROFILES` (`labour-compliance.ts:132-152`) are chemical/applicator oriented; `rollInjury` does use `safetyIncidentRate(...) × heatFactor` and `ppeHazardFactor(state)` (`labor-system.ts:218-220,360`) and `heatInjuryFactor` reads the nightly `tMaxC` (`:938`), so safety is not cosmetic. However no cut-resistant PPE profile or bloom-window heat gate is bound to a flower cut, and `buyPPE`/`fileLabourFiling` are generic handlers (`registry/compliance.ts:811,842`).

**Fix:** Add a `cut_gloves` PPE profile to `PPE_PROFILES` and require it plus `heatInjuryFactor` in the new `flower_cut` activation gate.

**Positive regression:** A cutter without `cut_gloves` in dangerous heat is refused with an actionable enabling tool.

**Negative regression:** PPE and heat change nothing for a cut; the test must fail after the fix.

## Regression scenarios

Positive: a cutter without required cut PPE in dangerous heat is refused. Negative: PPE purchase changes nothing for a cut; test must fail after F-05 lands.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed; see the evidence matrix.
