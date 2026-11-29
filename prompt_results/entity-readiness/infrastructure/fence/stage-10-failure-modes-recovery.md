# Stage 10 — Failure modes and recovery (`fence`)

**Verdict: Partially functional.** Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**: overdue inspection → Night draw + repeated due notice: Partial (FEN-05). Failed asset → kind notices + field/pasture block + theft uplift: Pass (FEN-04 limits disclosure). Blocked work → structured gate with repair tool: Pass. Theft loss → live at Night: Pass. Storm damage → no live caller: Fail (FEN-01). Flood exposure → live, protection refuses id: Partial (FEN-03). Duplicate repair → `NO_REPAIR_NEEDED`/`NO_CONSTRUCT_REMAINING`: Pass.

**Complete trace**: inspect/repair/protect/status + work-order tools with M/A/E or `*` gates → all rejections are coded and non-destructive (`VALIDATION_ERROR`, `UNKNOWN_ID`, `INSUFFICIENT_CASH`, `PRECONDITION_FAILED`, `UNKNOWN_ASSET`, `NO_FLOOD`) → successful recovery restores condition/failure/service and deters theft; rejected repair mints neither condition nor cash because the helper no-ops when `applied === false` → Night failure/pauses/theft/observation as in stages 3-8 → invariants at night close → NAV restored once. Exact symbols: `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `infrastructureFieldGate`, `theftExposureFactor`, `protectAssetsFromFlood`.

**Findings**: FEN-01, FEN-03, FEN-04, FEN-05 open.
