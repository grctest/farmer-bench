# Stage 7 — Failure modes and recovery

**Verdict: Functional in source — every named rejection is specific and
non-destructive; the field-level duplicate guard has no committed test.**

## Failure matrix

| Case | Condition | Result code / data | Destructive? | Recovery | Class |
|---|---|---|---|---|---|
| Six-release cap | `active.length >= MAX_BENEFICIAL_RELEASES_PER_FIELD` | `RECORD_CAP_EXCEEDED` (`beneficials.ts:150-154`) | no — returns original state before ledger/lot | wait for expiry or use another field/beneficial | `source-verified`; committed-artifact test at `tests/unit/biofixes-beneficials.test.ts:114` |
| Insufficient cash | `cashCents < costCents` | `INSUFFICIENT_FUNDS` (`beneficials.ts:168-170`) | no | sell grain / draw credit / smaller field | `source-verified` |
| Insufficient inventory (explicit lot) | explicit `lotId` missing or `quantity < 1` | `INSUFFICIENT_INVENTORY` (`beneficials.ts:156-166`) | no | omit `lotId` (cash-only path) or `order_input` a matching lot | `source-verified`; lot behaviour covered at `tests/unit/biofixes-beneficials.test.ts:152` |
| Invalid target pest | `beneficialId` not a key of `BENEFICIAL_PROFILES` | `UNKNOWN_PRODUCT` with `{fieldId, beneficialId}` (`field-work.ts:1890-1892`) | no | list from the catalogue; no valid ids returned (PW-09) | `source-verified` |
| Incompatible crop | crop has no targeted guild (`beneficialTargetsCrop` false) | `INCOMPATIBLE_BENEFICIAL` (`beneficials.ts:145-147`) | no | choose a matching crop field | `source-verified`; test at `tests/unit/biofixes-beneficials.test.ts:189` |
| No active crop | `cropStand` undefined | `NO_ACTIVE_CROP` (`beneficials.ts:144`) | no | plant first | `source-verified`; test at `:241` |
| Duplicate same-day release | `beneficialReleasedToday` | `PRECONDITION_FAILED` with `data.code:'DUPLICATE_RELEASE'` (`field-work.ts:1897-1910`) | no — checked before `releaseBeneficials` | wait a day | `source-verified`; only the greenhouse path is tested (`biofixes-beneficials.test.ts:335`), field path untested (PW-09) |
| Expired release | window ended or year changed | no error; the record is inactive, suppression returns 1, and a new release is allowed (`isActiveBeneficialRelease`) | no | release again | `source-verified`; cap reset test at `:88` |
| Unknown field | no matching `fieldId` | `UNKNOWN_FIELD` (`beneficials.ts:136`) | no | use `get_fields` | `source-verified` |
| Duplicate registration | n/a | n/a — one entry at `field-work.ts:1876`; `TOOL_BY_NAME` would throw at load | n/a | n/a | `source-verified` |

## Recovery and error classification

- The named codes are registered in `src/farmbench/tools/tool-codes.ts`
  (`RECORD_CAP_EXCEEDED` at :542, `INCOMPATIBLE_BENEFICIAL` at :283/:787,
  `INSUFFICIENT_INVENTORY` at :274/:788, `INSUFFICIENT_FUNDS` at :273,
  `UNKNOWN_PRODUCT` at :455, `DUPLICATE_RELEASE` at :673/:950).
  `INSUFFICIENT_FUNDS` maps to the canonical `INSUFFICIENT_CASH`
  (`LEGACY_TOOL_CODE_ALIASES`, `tool-codes.ts:69`), so it is a domain
  rejection, not a harness fault.
- Refusals are returned as `{ state, code, data }`; nothing is posted, so the
  farm state is byte-identical on failure.
- The dispatcher's content-addressed idempotency cache
  (`runner/dispatcher.ts:939`) prevents a retried identical call in the same
  round from charging twice.
- The cap counts active releases only, so a refused seventh release leaves the
  six existing records intact.

## Gaps

- **PW-02:** the stage gate is missing — a paid release after the vegetative
  stage is accepted and charged but cannot be effective at settlement.
- **PW-09:** refusal payloads are thin (`{fieldId, beneficialId}`), do not
  list valid ids or a recovery/enabling tool, and the field duplicate guard is
  not covered by a committed test.
- **PW-06:** a later-day repeat of the same active beneficial is accepted and
  charged; only the same-day duplicate is refused.
