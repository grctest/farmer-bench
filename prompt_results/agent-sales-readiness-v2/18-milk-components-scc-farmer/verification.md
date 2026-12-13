# Verification notes

## Scope and method

- Workspace: `/workspace/farmer-bench` only. Source-only audit of `src/farmbench/**` against `lat.md/livestock.md`, `lat.md/enterprise-economics.md`, `lat.md/environmental-systems.md` and `README.md`.
- **No runtime probes** (rerun rules): no dispatcher, app, full test suite, check chain or model provider. Runtime outcomes are *not re-probed*; every finding is a file/symbol trace.

## Evidence index

| Claim | Evidence |
| --- | --- |
| Components reach cash | `dairy-operations.ts#milkSettlementMultiplier` -> `milkComponentPricing` -> `registry-livestock-sales.ts:1262-1265` |
| SCC tier is live | `calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt` called at `dairy-operations.ts:1259` |
| Grade is a label, not a second price | `dairy-operations.ts#milkGrade:751-780`; `registry-livestock-sales.ts:681-693` |
| Cold-chain gates disagree | `dairy-operations.ts#tankCoolingOk:179-184` vs `#milkOutletBlock:972-978`; `registry-livestock-sales.ts:1020-1055`, `1271-1300` |
| Caller prices ignored | `registry-livestock-sales.ts:193-201`, `488-490`, `1573-1575` |

## Environment limitations

None - no I/O errors; no path skipped.

## Not done (by rule)

- No `lat check`, no lat.md edits (RULES.md forbids modifying lat.md/ in this batch).
- No fixed-seed 365-day dispatcher run.
