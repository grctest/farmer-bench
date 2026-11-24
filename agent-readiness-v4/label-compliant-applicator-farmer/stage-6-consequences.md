# Stage 6 — Consequences (v4)

**Works now.** Recorded violations feed real outcomes: REI is set on spray work orders, drift complaints damage apiary standing (`applySprayDriftComplaints`, `recordNeighbourComplaint`), efficacy/seedbank/carryover settle, and the Night inspection lottery fines labelled cuts. The v3 $80 first-spray `PLANT_BACK` fine is gone (F-04).

**Partially improved.** F-06: `resistanceFactorAfterSpray`/`RESISTANCE_SAME_MODE_TRIP` (`src/farmbench/engine/application-constraints.ts:1296,1307`) now have callers in `agronomy.ts`, `spatial-nutrients-spray-health.ts` and `pests.ts`, so mode-of-action resistance is modeled on health paths — but the `standard` booking gate still uses `(field.sprayApplications ?? 0) * 0.05` without a mode (`src/farmbench/tools/registry/field-work.ts:139-148`). F-08: `driftComplaintRisk` and `priceSprayStopBreach` now have callers; `applySprayTicketDriftTerm` remains dead. F-07: `reiEntryOutcome`/`REI_OVERRIDE_MODES` are still unused by activation. Source-verified, runtime not re-probed.

**Fix.** Carry `modeOfAction` from the label into spray effects and make the booking gate read the published factor; drive activation from `reiEntryOutcome`; see `findings-and-fixes.md#F-06/#F-07/#F-08`.
