# Stage 7 — Failure modes and recovery

**Verdict: Functional on source; refusal payloads are thin (LW-08) and a
zero-quantity lot can block the default path (LW-02). Runtime not re-probed.**

## Audited entity and scenario

`release_beneficials` with `beneficialId: 'lacewing'` under each failure mode;
seed `lacewing-audit-2026`, ruleset `realism_v1`, opening `standard`, horizon
365 days.

## Failure-mode matrix

| Mode | Trigger | Code returned | State destroyed? | Payload / recovery |
|---|---|---|---|---|
| Six-release cap | 6 active releases on the field | `RECORD_CAP_EXCEEDED` (`beneficials.ts:152`) | no — returned before ledger/lot | `{fieldId, beneficialId}` only; recover by waiting for an active window to expire or using another field |
| Insufficient cash | `finance.cashCents < 2200 × acres` | `INSUFFICIENT_FUNDS` (`beneficials.ts:172`) | no | `{fieldId, beneficialId}`; enabling tool is implicitly `sell_spot`/cash sources |
| Missing explicit lot | `lotId` names a non-matching lot | `INSUFFICIENT_INVENTORY` (`beneficials.ts:161`) | no | `{fieldId, beneficialId}` |
| Zero-quantity matching lot | a consumed `beneficial:lacewing` lot is matched first | `INSUFFICIENT_INVENTORY` (`beneficials.ts:166`) | no | Blocks the cash-only path even when cash and other lots exist (LW-02) |
| No active crop | field has no `cropStand` | `NO_ACTIVE_CROP` (`beneficials.ts:144`) | no | `{fieldId, beneficialId}` |
| Invalid crop/target | e.g. wheat field (no lacewing-targeted guild) | `INCOMPATIBLE_BENEFICIAL` (`beneficials.ts:146`) | no | `{fieldId, beneficialId}`; recover via `beneficialEligibility` in observation |
| Unknown beneficial id | `beneficialId: 'nope'` | `UNKNOWN_PRODUCT` (`field-work.ts:1890`) | no | does not list valid ids (LW-08) |
| Unknown field | field id absent | `UNKNOWN_FIELD` (`beneficials.ts:139`) | no | `{fieldId, beneficialId}` |
| Duplicate same-day | same field + same beneficial already released today | `PRECONDITION_FAILED` with `data.code: 'DUPLICATE_RELEASE'` (`field-work.ts:1897-1910`) | no | reason text present |
| Missing required args | no `fieldId` or no `beneficialId` | boundary `VALIDATION_ERROR` (required alternatives, `registry.ts:578`) | no | named path in issues |
| Night / wrong phase | clock phase night or reflection | `PHASE_NOT_ALLOWED` (dispatcher phase gate) | no | `enablingTool: 'advance_one_day'` on phase rejection |
| Expired release | day > `untilDay` or new year | not an error — an expired release simply drops out of `activeBeneficialReleaseView` and `beneficialSuppression` returns 1; a new release is allowed | n/a | re-release permitted; the old record references no active state |

## Non-destructiveness

Every rejection path in `releaseBeneficials` (`beneficials.ts:129-205`) returns
`{ ok: false, code }` **before** `postLedgerEntry` or `consumeBeneficialLot`, and
the handler returns the original `state` object for every non-OK result. The
dispatcher boundary also validates the required alternatives before the handler
runs, so malformed calls cannot reach a mutation.

## Recovery paths

- Cap: wait for an active window to expire (or spray a broad-spectrum
  insecticide if appropriate), or choose another field; `beneficialCap` in the
  field observation reports `remaining`.
- Cash: raise cash (harvest/sale/loan), then retry; the cost is
  `2,200 × acres`.
- Inventory: pass a valid `lotId` (or order a fresh `beneficial:lacewing` lot);
  the zero-quantity lot issue (LW-02) means an agent that consumes one lot
  must pass an explicit lot id or repair the lot list.
- Incompatibility: read `beneficialEligibility` in observation; pick a field
  whose crop has a targeted guild (`soybean` for aphid/corn rootworm hosts).
- Duplicate: wait until the next day; only same-day duplicates are refused.

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| Cap rejection is pre-charge | `source-verified` | `beneficials.ts:152` |
| Cash rejection is pre-charge | `source-verified` | `beneficials.ts:172` |
| Inventory rejection is pre-charge | `source-verified` | `beneficials.ts:156-166` |
| Incompatibility refusal precedes the ledger | `source-verified` | `beneficials.ts:146`; `beneficialTargetsCrop` |
| Unknown product/field codes | `source-verified` | `field-work.ts:1890`; `beneficials.ts:139` |
| Duplicate same-day refusal | `source-verified` | `field-work.ts:1897-1910` |
| Zero-quantity lot blocks default path | `source-verified` | `beneficials.ts:156-166` |
| Expired release is inert and re-releasable | `source-verified` | `isActiveBeneficialRelease`; `beneficialCapSummary` |

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | `release_beneficials` |
| Exact schema | stage-2 schema |
| Registration / availability | stage 2 |
| Handler | `field-work.ts:1876`; `beneficials.ts#releaseBeneficials` |
| Engine mutation | none on rejection |
| Scheduler / Night caller | n/a (synchronous) |
| Persisted state / invariants | state returned unchanged on rejection |
| Observation / alert | `beneficialEligibility` publishes refusal reasons before calling |
| Ledger / NAV settlement | no posting on rejection |
| Evidence class | `source-verified` (runtime not re-probed) |

## Notes

- There is no caller-supplied `pestId`; a release targets the fixed
  `BENEFICIAL_PROFILES.lacewing.targetPestIds` and the crop compatibility gate
  is the effective "invalid target" boundary.
- `beneficialFieldEligibility` (observation) does not check cash or inventory,
  so an agent may see `eligible: true` and only learn of
  `INSUFFICIENT_FUNDS`/`INSUFFICIENT_INVENTORY` at call time (LW-10).
