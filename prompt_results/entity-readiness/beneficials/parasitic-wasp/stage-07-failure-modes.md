# Stage 7 - Failure modes and recovery

**Scenario:** seed `wasp-audit-2026`, standard ruleset, corn on `F-001`; each rejection exercised conceptually against the current source. Not run.
**Verdict:** partial. Every documented rejection is specific, happens before any ledger or inventory write, and returns the input state. Recovery is mostly possible, but the exhausted-lot rejection is not recoverable by the default call path, and several rejections carry no recovery detail.

## Evidence matrix

| Failure | Code and source | Destructive? | Recoverable? | Evidence class |
|---|---|---|---|---|
| Six active releases | `RECORD_CAP_EXCEEDED` (`beneficials.ts` 152-154) | no (before ledger) | yes: wait for expiry, which frees the cap | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` (172-174) | no | yes: earn/borrow cash | source-verified |
| Insufficient inventory (explicit lot) | `INSUFFICIENT_INVENTORY` (162-164) | no | yes: order the product or omit the lot id | source-verified |
| Exhausted matching lot (implicit) | `INSUFFICIENT_INVENTORY` (165-167) | no | **no** by the default call: the zero-quantity lot still matches first (WSP-02) | source-verified |
| Invalid target pest / crop | `INCOMPATIBLE_BENEFICIAL` (145-147); no pest argument exists | no | yes: choose a hosting crop | source-verified |
| Expired release | not an error: the record is inactive (`isActiveBeneficialRelease` 75-84) | no | yes: release again | source-verified |
| Duplicate same-day release | `PRECONDITION_FAILED` + `DUPLICATE_RELEASE` (handler 1745-1759) | no | yes: next day, or a different organism | source-verified |
| Unknown field / product | `UNKNOWN_FIELD` (140); `UNKNOWN_PRODUCT` (142, handler 1738) | no | yes: correct the id | source-verified |
| No crop | `NO_ACTIVE_CROP` (143-144) | no | yes: plant first | source-verified |
| Missing required args | boundary `VALIDATION_ERROR` with named path (`registry.ts` 563-566; dispatcher 1362-1381) | no | yes | source-verified |

## Complete trace

| Layer | Observed | Exact source symbol | Evidence class |
|---|---|---|---|
| Tool/schema | required alternatives produce a named-path validation error for an empty call | `registry.ts` 563-566; `tool-validation.ts#validateToolArgs` 252 | source-verified |
| Registration/availability | the tool is present in M/A/E | `registry.ts#availableToolsForState` 1054-1088 | source-verified |
| Handler | duplicate guard before the engine; failure returns the input state | `field-work.ts` 1745-1796 | source-verified |
| Engine mutation | every domain gate precedes `postLedgerEntry` | `beneficials.ts` 140-197 | source-verified |
| Scheduler/Night caller | none | - | - |
| Persisted state/invariants | no partial write: the result state is only built on success (201-216) | `beneficials.ts` 201-216 | source-verified |
| Observation | codes are registered; no recovery hints in the payload | `tool-codes.ts` 263-264, 272, 428, 443, 530, 615; handler 1796 returns `{fieldId, beneficialId}` only |
| Ledger/NAV settlement | untouched on every rejection | `beneficials.ts` 140-174 | source-verified |

## Findings touched

- **WSP-02 (High):** after a matching lot reaches quantity 0 the default release is permanently rejected; passing a different non-empty lot id is the only workaround and the schema does not advertise that.
- **WSP-11 (Low):** the schema admits `beneficial` and `inventoryLotId`, but the field handler reads neither. `beneficial` alone fails the required-alternative clause (safe but confusing, since the property is listed); `inventoryLotId` is silently ignored, so the release may consume a different lot or none.
- Minor (Low, folded into stage 2/7 notes): `INSUFFICIENT_FUNDS` publishes no required/available cents, the cap rejection publishes no active count or soonest expiry, and `INCOMPATIBLE_BENEFICIAL` publishes no target/crop explanation. Recovery still exists via `scout_field`, the observation catalogue and `get_inventory`.
- The six-release cap is per field and counts only active records, so it cannot permanently brick a field; the year boundary clears it.
