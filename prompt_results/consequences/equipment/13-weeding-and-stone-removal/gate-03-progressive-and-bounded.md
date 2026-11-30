# Gate 03 — Progressive and bounded

Seedbank, bruise risk, compaction, wear and debt worsen under explicit clamps with integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Bruise curve | Dockage pct bounded 0..1 | src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct |
| Damage prob | Probability bounded | src/farmbench/engine/soil-grading.ts#stoneDamageProbability |
| Quality floor | Quality factor floor 0.7 | src/farmbench/engine/soil-grading.ts#stoneQualityFactor |
| Ceiling | Per-crop stone ceiling | src/farmbench/engine/soil-grading.ts#stoneCeilingByCrop |
| Grounded line | Hard stop at 40 | src/farmbench/engine/machinery.ts#GROUNDED_CONDITION |
| Repair quote | Bounded parts/labour quote | src/farmbench/engine/machinery.ts#repairQuoteCents |
| Downtime | Bounded downtime days | src/farmbench/engine/machinery.ts#repairDowntimeDays |
| Fouling refusal | Refusal at 0.5 fouling | src/farmbench/tools/registry/machinery-logistics.ts#IMPLEMENT_FOULING_REFUSAL_PCT |
| Treatment charge | Bounded species charge | src/farmbench/engine/pests.ts#weedSpeciesTreatmentChargeCents |
| Integer settle | Cents-integer ledger | src/farmbench/engine/ledger.ts#postLedgerEntry |

Verdict: Pass — progression is clamped and integer-settled.

Evidence class: source-verified
