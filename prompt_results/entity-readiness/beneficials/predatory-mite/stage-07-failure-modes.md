# Stage 7 — Failure modes and recovery

**Stage verdict: Partially functional (source-verified; runtime not re-probed).**
Every enumerated failure has a specific, registered, non-destructive code. The
remaining friction is thin refusal payloads (P-08) and the missing
`enablingTool`/valid-id list.

## Audited entity and scenario

`predatory_mite` on soybean, seed `predatory-mite-audit-2026`, ruleset
`realism_v1`, opening `standard`, horizon 365 days.

## Failure-mode matrix

| Mode | Trigger | Result code | State/cash/inventory | Recovery path |
|---|---|---|---|---|
| Unknown beneficial / target | `beneficialId` not a `BENEFICIAL_PROFILES` key | `UNKNOWN_PRODUCT` (`field-work.ts:1890-1892`) | unchanged (returned before engine) | `get_observation` → `catalogues.beneficials` lists valid ids + costs |
| Incompatible target crop | e.g. `predatory_mite` on corn | `INCOMPATIBLE_BENEFICIAL` (`beneficials.ts:145-147`) | unchanged | `beneficialEligibility` (field projection) names the refusal reason + `cropId`; choose a soybean field |
| No active crop | bare field | `NO_ACTIVE_CROP` (`beneficials.ts:143-144`) | unchanged | plant first (`plant_field`, then `advance_one_day` to the work window) |
| Six-release cap | 6 active releases on the field | `RECORD_CAP_EXCEEDED` (`beneficials.ts:152-154`) | unchanged | wait for expiry (`daysRemaining`/expiry alert) or use another field |
| Insufficient cash | `cashCents < costCents` | `INSUFFICIENT_FUNDS` (`beneficials.ts:172-174`); registered legacy alias `INSUFFICIENT_CASH` | unchanged; no ledger post | sell product (`sell_spot`/`sell_product`), borrow, or wait |
| Insufficient inventory | explicit `lotId` not a matching lot, or matching lot quantity `< 1` | `INSUFFICIENT_INVENTORY` (`beneficials.ts:162-167`) | unchanged | `order_input` the 2,000¢ `beneficial:predatory_mite` SKU (next-morning delivery) or omit `lotId` |
| Same-day duplicate | same beneficial already released today | `PRECONDITION_FAILED` with `data.code: 'DUPLICATE_RELEASE'` (`field-work.ts:1897-1910`) | unchanged; no double charge | use a different day (the window persists 28 days) |
| Expired release | window passed (`clock.day > untilDay` or year changed) | no rejection; release simply not active | n/a | re-release (cap is active-only) and/or `scout_field` shows the state |
| Unknown field | `fieldId` not in state | `UNKNOWN_FIELD` (`beneficials.ts:140`) | unchanged | `get_fields` |

All handler/engine refusal paths return the original state object; the ledger
post is created only after every gate passes (`beneficials.ts:186-218`), and
`postLedgerEntry` is never called on a refusal.

## Non-destructive verification (source)

- `releaseBeneficials` builds the ledger via `postLedgerEntry` and mutates
  `fields`/`inventory` only at the end of the success branch.
- The handler's duplicate check returns `{ state, ... }` without calling
  `releaseBeneficials`.
- `beneficialFieldEligibility` mirrors the handler gates (`UNKNOWN_PRODUCT`,
  `NO_ACTIVE_CROP`, `INCOMPATIBLE_BENEFICIAL`, `RECORD_CAP_EXCEEDED`,
  `RELEASED_TODAY`) so a picker can pre-flight refusals.

## Residual friction

- Refusal payloads are `{ fieldId, beneficialId }` (plus `code` for the
  duplicate); they carry no `validBeneficialIds` and no `enablingTool` (P-08).
- The cap/cash/inventory refusals do not tell the agent the next enabling tool
  (e.g. `order_input`, `sell_spot`, `advance_one_day`).
- The prompt's "invalid target pest" is not caller-controllable: the target is
  fixed by the profile, so the closest tool-level failure is an unknown
  `beneficialId` (`UNKNOWN_PRODUCT`) or an incompatible crop
  (`INCOMPATIBLE_BENEFICIAL`).

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| `UNKNOWN_PRODUCT` gate | `source-verified` | `field-work.ts:1890-1892` |
| `INCOMPATIBLE_BENEFICIAL` gate | `source-verified` | `beneficials.ts:145-147`, `448-455` |
| `NO_ACTIVE_CROP` gate | `source-verified` | `beneficials.ts:143-144` |
| `RECORD_CAP_EXCEEDED` gate | `source-verified` | `beneficials.ts:148-154` |
| `INSUFFICIENT_FUNDS` gate | `source-verified` | `beneficials.ts:172-174`; alias at `tool-codes.ts:69` |
| `INSUFFICIENT_INVENTORY` gate | `source-verified` | `beneficials.ts:161-167` |
| Duplicate same-day refusal | `source-verified` | `field-work.ts:1897-1910`; code registered at `tool-codes.ts:673/950` |
| Expiry is passive | `source-verified` | `isActiveBeneficialRelease` (75) |
| Codes are registered domain rejections | `source-verified` | `src/farmbench/tools/tool-codes.ts`; `toolStatusForCode` maps to `rejected` |
| Committed tests cover cap, empty field, incompatible crop, duplicate | `committed-artifact` | `tests/unit/biofixes-beneficials.test.ts` |

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | `release_beneficials` |
| Exact schema | stage 2 |
| Registration / availability | stage 2 |
| Handler | `field-work.ts#release_beneficials` (1876) |
| Engine mutation | `beneficials.ts#releaseBeneficials` (only after gates) |
| Scheduler / Night caller | none |
| Persisted state / invariants | unchanged on refusal |
| Observation / alert | `beneficialEligibility` reasons; `beneficialCapSummary` |
| Ledger / NAV settlement | no post on refusal |
| Evidence class | `source-verified` |
