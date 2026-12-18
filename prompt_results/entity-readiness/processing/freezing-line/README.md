# Freezing processing line — individual-entity agent-readiness audit

- **Prompt**: `prompts/plan-prompt/processing-04-freezing-line.md`
- **Entity**: the `freezing` value-added processing line (`Blast freezer`) and its `processed_freezing` lots.
- **Evidence frame (recorded, not executed)**: seed `1`, `standard` ruleset, default opening scenario, 365-day / 4-phase-day horizon.
- **Runtime probe**: **not re-probed**. No fixed-seed dispatcher probe was authorized; no `bun test`, check chain, or live model provider was used. Every current claim is **source-verified** from the present working tree. Prior-report text is labelled **historical** and was used only as a lead. Committed artifacts are **committed-artifact** evidence, not proof of today's behavior.

## Overall verdict

**Partially functional.** The single-line end-to-end loop is present and source-reachable: the `freezing` profile is bounded and priced, `build_processing_line` charges 5,600,000¢ from state and appends a NAV-bearing structure with an `ALREADY_INSTALLED` guard, `process_value_added_batch` draws a real raw lot, applies the 0.97 yield, mints a `VAL-LOT-…`/`VAL-BATCH-…` kg lot and ignores caller quantity/price, Night spoilage ages the lot and posts one cash-neutral write-down, and both `sell_direct` and `sell_product` settle at the engine 1,500¢/kg register with a shared spoil/withdrawal gate. Two open High gaps and three lower gaps keep it short of fully functional.

- **Technical support**: core loop present and source-reachable; 2 High + 2 Medium + 1 Low findings remain.
- **Economic result**: **not established**. No fixed-seed 365-day run was performed, and the published scripted reference driver does not exercise this line. Source-derived unit arithmetic is positive *conditional on obtaining raw produce lots* (§ Stage 9); this proves neither seed-specific profitability nor a completed-season path.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Identity and line profile | [stage-01-identity.md](stage-01-identity.md) | Fully functional |
| 2. Build and capital | [stage-02-build.md](stage-02-build.md) | Fully functional |
| 3. Batch processing and lot minting | [stage-03-batch.md](stage-03-batch.md) | Partial |
| 4. Shelf life and spoilage | [stage-04-spoilage.md](stage-04-spoilage.md) | Fully functional |
| 5. Sale gate and price authority | [stage-05-sale-gate.md](stage-05-sale-gate.md) | Fully functional |
| 6. Postharvest interaction | [stage-06-postharvest.md](stage-06-postharvest.md) | Partial |
| 7. Observation and alerts | [stage-07-observation.md](stage-07-observation.md) | Fully functional |
| 8. Failure modes and recovery | [stage-08-failures.md](stage-08-failures.md) | Partial |
| 9. Profit, invariants, repeatability | [stage-09-profit.md](stage-09-profit.md) | Not verifiable |

A compact cross-stage matrix is in [stages.md](stages.md).

## Findings

See [findings-and-fixes.md](findings-and-fixes.md) (5 open findings, ranked) and [verification.md](verification.md) (source files, method, limits, and resolved-since-prior-audit record).
