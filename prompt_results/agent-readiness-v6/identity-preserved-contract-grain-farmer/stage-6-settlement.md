# Stage 6 — Settlement

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

settle_specialty_contract (M/A/E) against a real lot, bounded quantity and signed contract; IP premium vs failed-lot discount and malting contract vs feed fallback; parity with sell_spot, settle_elevator, sell_direct and crop redirection, including Night delivery misses.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract — markets, M/A/E` | one entry; action settle_specialty | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#settle_specialty_contract` | lotId/quantity/contractId/malting aliases admitted; caller price keys filtered from generated schema | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated validation schema with REQUIRED_TOOL_ARGS extras | source-verified |
| Handler | `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract` | caps quantity to lot, checks documents, settledLotIds and identity gates | source-verified |
| Engine mutation | `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents / #maltingBarleySettlementCents` | premium vs feed fallback; caller prices ignored | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` | Night miss updates standing and miss funds; no direct specialty cash | source-verified |
| Persisted state / invariants | `src/farmbench/tools/registry/markets-specialty.ts#withSignedContracts` | settledLotIds appended once; lot quantity consumed | source-verified |
| Observation | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | forward contract deadlines shown; specialty helper unwired | source-verified |
| Ledger / NAV / scoring | `src/farmbench/tools/registry/markets-specialty.ts#postSpecialtySettlement` | cash/crop_sales double-entry and NAV cash recompute | source-verified |

## Positive path

A conforming lot with all required documents settles the engine market price plus the capped IP premium; malting in spec pays contractPrice and out of spec pays feedPrice; one cash/crop_sales memo posts and the contract records the lot id.

## Negative / guard path

UNKNOWN_LOT, UNKNOWN_CONTRACT, MISSING_DOCUMENT, ALREADY_SETTLED, IDENTITY_GATES_FAILED, MALTING_SPEC_REQUIRED, PLANTING_BLOCKED and INVALID_SALE are distinct and non-destructive. Cross-outlet parity fails only on the Night limit-order path, not on the registered specialty/elevator/spot tools.

## Exact citations

- `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`
- `src/farmbench/engine/specialty-contracts.ts#maltingBarleySettlementCents`
- `src/farmbench/engine/specialty-contracts.ts#failedLotPriceCents`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
- `src/farmbench/engine/market-system.ts#settleLimitOrdersNight`
- `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V25-01 | High | Night limit-order fills bypass identity and lien gates. |
| V25-04 | Medium | specialty delivery deadline unwired. |
