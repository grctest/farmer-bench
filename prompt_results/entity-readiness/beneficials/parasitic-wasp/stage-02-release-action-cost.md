# Stage 2 - Release action and cost

**Scenario:** seed `wasp-audit-2026`, standard ruleset, corn on the 40-acre `F-001`, release in a M/A/E phase. Not run.
**Verdict:** partial. The action is exposed, reachable and priced per acre; the charge is posted once with a balanced ledger entry; the cap is enforced on active records; rejections return the input state. The input-lot path is defective after one use (WSP-02) and the per-each lot price does not net against the per-acre charge (WSP-12).

## Evidence matrix

| Gate | Result | Evidence class | Exact source symbol |
|---|---|---|---|
| Exposed | pass | source-verified | `field-work.ts` 1724; schema required alternatives `registry.ts` 563-566 |
| Reachable in phase and state | pass | source-verified | phase `M/A/E`; no `available`, `prerequisite` or livestock/external-labor gate (`registry.ts#availableToolsForState`) |
| Per-acre charge `2,600 x acres` | pass | source-verified | `beneficials.ts#releaseBeneficials` 168-171 (`Math.max(1, Math.round(field.acres * profile.costCentsPerAcre))`); 40 acres = 104,000¢ |
| Cash gate before posting | pass | source-verified | 172-174 (`INSUFFICIENT_FUNDS`) |
| Balanced ledger post | pass | source-verified | 185-197 (debit `crop_protection`, credit `cash`); cash reset from the ledger at 211-215 |
| Dated release with 25-day window | pass (year clamp: WSP-09) | source-verified | 178-184 (`releasedYearIndex`, `releasedDay`, `untilDay = min(365, day + 25 - 1)`) |
| Six-release cap on active records | pass | source-verified | 148-154; cap constant line 60 |
| Rejected release posts no cash or inventory | pass | source-verified | every gate (140-174) precedes `postLedgerEntry` (185) and `consumeBeneficialLot` (198); the handler returns the input `state` on failure (1796) |
| Same-day duplicate rejected without charge | pass | source-verified | handler 1745-1759 (`PRECONDITION_FAILED` + `DUPLICATE_RELEASE`) |
| Input lot decremented when present | partial | source-verified | 155-167 and `#consumeBeneficialLot` 220-229 (quantity only; zero-quantity lot retained) |
| Result publishes cost, id, provenance | pass | source-verified | handler 1771-1796 (`costCents`, `priceBasis: 'per_acre'`, `acres`, `releaseId`, `lotId`, `provenanceId`, `suppression`) |
| Committed test pins the per-acre basis | pass | committed-artifact | `tests/beneficial-release.test.ts` 46-77 |

## Complete trace

| Layer | Observed | Exact source symbol | Evidence class |
|---|---|---|---|
| Tool/schema | required `fieldId/field_id` + `beneficialId/beneficial_id`; optional `lotId/lot_id`; also admits `beneficial` and `inventoryLotId` (WSP-11) | `registry.ts` 563-566; `input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` 1199+ | source-verified |
| Normalization | `beneficial_id -> beneficialId`; `lot_id` is mirrored to `inventoryLotId` but kept | `registry-types.ts#normalizeToolArgKeys` 354-402; `#TOOL_ARG_ALIASES` 315 | source-verified |
| Boundary validation | closed schema + required alternatives | `runner/tool-validation.ts#validateToolArgs` 252; dispatcher 1362-1381 | source-verified |
| Handler | duplicate guard, engine call, result projection | `field-work.ts` 1730-1797 | source-verified |
| Engine mutation | nine gates, ledger post, lot consume, field record | `beneficials.ts#releaseBeneficials` 129-217 | source-verified |
| Scheduler/Night caller | none: the action is synchronous; the agronomy tick consumes the record on every following tick | `agronomy.ts` 1691-1755 | source-verified |
| Persisted state/invariants | `field.beneficials`; dispatcher runs `assertStateInvariants` before commit | `invariants-extra.ts` 466-513; `runner/dispatcher.ts` 1618-1640 | source-verified |
| Observation | result data; later `scout_field`/field status views | `field-work.ts` 994; `observe-alerts.ts` 3900 | source-verified |
| Ledger/NAV | cash down by the charge; the expense reduces NAV through cash | `beneficials.ts` 185-215; `scoring.ts#collectRawSums` 771-779 | source-verified |

## Findings touched

- **WSP-02 (High):** an exhausted matching lot is kept at quantity 0 with its full `valueCents`; later releases without an explicit lot id match it first and fail `INSUFFICIENT_INVENTORY`, and the lot keeps counting in NAV.
- **WSP-12 (Low):** the catalog row is priced per `each` while the release charges per acre and never nets the lot price.
- **WSP-11 (Low):** `beneficial` and `inventoryLotId` are admitted by the schema but not read by this handler.
- **WSP-09 (Low):** the year-boundary clamp can shorten the 25-day window without notice.
- Minor: rejection payloads carry only `{fieldId, beneficialId}` - no `requiredCents`/`availableCents`, cap count or expiry hint (recoverability is thin). `INSUFFICIENT_FUNDS` is the legacy code (canonical `INSUFFICIENT_CASH`), which is registered and rejected cleanly.
- Minor: `beneficials.ts` line 67 tells callers to sync with `buy_input`, a tool name that does not exist in the registry (`order_input` is the live purchasing tool).
