# Stage 7 — Failure modes and recovery

**Verdict: Functional on source (all gates fail before any write).**

## Audited entity and scenario

`lady_beetle` release tool; seed `lady-beetle-audit-2026`, ruleset
`realism_v1`, opening `standard`, horizon 365 days. All failure paths below
return the original `state` (no ledger entry, no inventory decrement).

## Enumerated failure modes

| Mode | Trigger | Code | Specific? | Recoverable next step |
|---|---|---|---|---|
| Six-release cap | 6 active releases on the field | `RECORD_CAP_EXCEEDED` (`beneficials.ts:150`) | yes (named code) | wait for expiry (≤30 days) or release on another field; `beneficialCapSummary.remaining` shows 0 |
| Insufficient cash | `cashCents < acres × 1800` | `INSUFFICIENT_FUNDS` (`beneficials.ts:172`) | yes | sell a lot / borrow; no partial posting |
| Insufficient inventory | explicit `lotId` missing/wrong product or matching lot `quantity < 1` | `INSUFFICIENT_INVENTORY` (`beneficials.ts:160,164`) | yes | omit `lotId` to use the cash-only path, or `order_input` `beneficial:lady_beetle` |
| Invalid target pest / product | `beneficialId` not in `BENEFICIAL_PROFILES` | `UNKNOWN_PRODUCT` (`field-work.ts:1891`) | yes, but response does not list valid ids | use a published id from `catalogues.beneficials` |
| Incompatible crop/pest | beneficial targets no published guild of the crop (e.g., `lady_beetle` on corn) | `INCOMPATIBLE_BENEFICIAL` (`beneficials.ts:145`) | yes (via `beneficialTargetsCrop`) | pick a beneficial whose `targetPestIds` intersects the crop's pest profiles |
| No crop | field bare or no stand | `NO_ACTIVE_CROP` (`beneficials.ts:143`) | yes | plant the crop first |
| Expired release | release older than `untilDay` or prior year | not an error; `isActiveBeneficialRelease` returns false | n/a | it simply no longer consumes the cap or suppresses; release again |
| Duplicate release | same beneficial already released on this field today | `PRECONDITION_FAILED` with `code: 'DUPLICATE_RELEASE'` (`field-work.ts:1902-1910`) | yes, includes `reason` | release a different beneficial, or retry a later day |
| Unknown field | bad `fieldId` | `UNKNOWN_FIELD` | yes | use `get_fields` |
| Unknown arg keys (e.g., a caller-supplied `targetPestId`) | not in the closed schema | `VALIDATION_ERROR` at `validateToolArgs` | yes (Ajv path) | do not pass target; it is derived from the profile |

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | `release_beneficials` (and `get_observation` for discovery) |
| Exact schema | stage-2 closed schema with required `fieldId`/`beneficialId` alternatives |
| Registration / availability | as stage 2 (M/A/E, field_work) |
| Handler | `field-work.ts#fieldWorkToolEntries` (lines 1885–1948) |
| Engine mutation | `beneficials.ts#releaseBeneficials` — every rejection precedes ledger/inventory write |
| Scheduler / Night caller | none on refusal; state unchanged |
| Persisted state / invariants | state returned untouched on every failure; invariants never see an invalid record |
| Observation / alert | specific result code + `data`; recovery via `catalogues.beneficials` / `get_observation` |
| Ledger / NAV settlement | no posting on any failure branch; successful path posts in stage 2 |
| Evidence class | `source-verified` |

## Non-destructive and idempotency details

- All engine rejects happen before `postLedgerEntry` and before
  `consumeBeneficialLot`, so neither cash nor inventory moves.
- `beneficialReleasedToday` (line 87) is checked in the handler before the
  engine call; the engine path does not itself check the same-day duplicate,
  so this guard is handler-owned.
- Release ids are globally unique across all fields via
  `uniqueBeneficialReleaseId` (`src/farmbench/core/ids.ts:395`) and the
  invariant rejects duplicates (`invariants-extra.ts:551`).
- The dispatcher's idempotency key prevents a repeated identical call in the
  same round from double-charging; a fresh `callId` with different args is a
  new call and the day-duplicate guard is the business-level dedupe.

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| Cap rejects without charge | `source-verified` | `beneficials.ts:150`; committed test `biofixes-beneficials` |
| Cash rejection before posting | `source-verified` | `beneficials.ts:172-174` |
| Inventory rejection before posting | `source-verified` | `beneficials.ts:158-165` |
| Invalid product rejection | `source-verified` | `field-work.ts:1890-1891` |
| Crop incompatibility before write | `source-verified` | `beneficials.ts:144-147` |
| No crop rejection | `source-verified` | `beneficials.ts:143-144` |
| Duplicate same-day rejection with reason | `source-verified` | `field-work.ts:1897-1910` |
| Expired release is inert, not blocking | `source-verified` | `isActiveBeneficialRelease`; `beneficialCapSummary` |
| All codes are registered | `source-verified` | `src/farmbench/tools/tool-codes.ts` (RECORD_CAP_EXCEEDED, INSUFFICIENT_INVENTORY, INCOMPATIBLE_BENEFICIAL, NO_ACTIVE_CROP, UNKNOWN_PRODUCT, INSUFFICIENT_FUNDS, DUPLICATE_RELEASE) |

## Low-severity observations

- Most error bodies carry only `{ fieldId, beneficialId }`; `UNKNOWN_PRODUCT`
  does not include the valid id list. This is friction, not a blocker (L-05).
- `INSUFFICIENT_FUNDS` is returned (rather than the older `INSUFFICIENT_CASH`
  alias) but both are registered and map to `rejected`, so the status is
  consistent.

