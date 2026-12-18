# Stage 7 - Failure modes and recovery

Scope: cap, cash, inventory, invalid target, expired release and duplicate release - each must be specific, non-destructive and recoverable.

Scenario: `beneficial-02-lacewing`, ruleset `realism_v1`, F-001 40 acres soybean, release day 140, horizon 365. Not run.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | every refusal code is a registered tool result code (`isKnownToolCode`) | source-verified | Pass |
| Reachable | all checks run before any ledger or inventory mutation | source-verified | Pass |
| Executed | dispatcher wraps them as `rejected` envelopes and witnesses the unchanged state hash | source-verified | Pass |
| Effective | codes are specific (`RECORD_CAP_EXCEEDED`, `INSUFFICIENT_CASH`, `INSUFFICIENT_INVENTORY`, `INCOMPATIBLE_BENEFICIAL`, `DUPLICATE_RELEASE`, `NO_ACTIVE_CROP`, `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`) | source-verified | Pass with BEN-W17 |
| Observable | observation publishes `maxActivePerField`, days remaining and the enabling tool | source-verified | Pass |
| Recoverable | each path has a next action, except the emptied-lot dead end (BEN-W6) and the closed-ledger harness fault (BEN-W12) | source-verified | Partial |

## Failure enumeration

| Failure | Where | Code and data | Destructive? | Recovery |
|---|---|---|---|---|
| Six active releases | `releaseBeneficials` cap check | `RECORD_CAP_EXCEEDED` `{fieldId, beneficialId}` | No | Wait for expiry, spray to retire, or use another field; `daysRemaining` is published |
| Insufficient cash | `releaseBeneficials` cash check | `INSUFFICIENT_FUNDS` canonicalised to `INSUFFICIENT_CASH` (rawCode kept) | No | Sell grain / borrow / cheaper field |
| Named lot missing | `releaseBeneficials` lot match | `INSUFFICIENT_INVENTORY` `{fieldId, beneficialId}` | No | Order input or omit `lotId` |
| Matching lot empty | same | `INSUFFICIENT_INVENTORY` | No | Pass the id of a stocked lot; the empty lot is not named (BEN-W17) and may be the only lot (BEN-W6) |
| Invalid beneficial id | tool pre-check | `UNKNOWN_PRODUCT` `{beneficialId}` | No | Use a published id from `catalogues.beneficials` |
| Crop with no targeted guild | `beneficialTargetsCrop` | `INCOMPATIBLE_BENEFICIAL` `{fieldId, beneficialId}` | No | Plant a soybean/corn stand or use a matching organism; the tool does not name which crops |
| No planted stand | `releaseBeneficials` | `NO_ACTIVE_CROP` | No | Plant first |
| Unknown field | `releaseBeneficials` | `UNKNOWN_FIELD` | No | Use a valid field id |
| Expired release | active predicate | not an error: record is hidden and off the cap | N/A | Release again |
| Duplicate same day | tool handler | `PRECONDITION_FAILED` with `code: 'DUPLICATE_RELEASE'` and a reason | No | Retry the next day |
| Ledger period closed | `postLedgerEntry` throws `TypeError` | `HARNESS_ERROR` (classified as a harness fault) | No state change | None surfaced; the attempt records a harness fault (BEN-W12) |
| Wrong phase | dispatcher phase gate | `PHASE_NOT_ALLOWED` with declared phase and `enablingTool: advance_one_day` | No | Wait for M/A/E |
| Round budget | dispatcher | `ROUND_BUDGET_EXHAUSTED` | No | End the phase |
| Three identical failures | dispatcher | `LIMIT_REACHED`, locked for the phase | No | Change the call or wait for the next phase |

## Trace

| Field | Reading |
|---|---|
| Tool / schema | `release_beneficials` |
| Registration / availability | M/A/E; no state predicate |
| Handler | `release_beneficials.invoke` duplicate guard and error projection |
| Engine mutation | `releaseBeneficials` ordered guards, then ledger/lot/field writes |
| Scheduler / Night caller | none (the agronomy tick only reads the record) |
| Persisted state / invariants | no partial write on refusal; `assertStateInvariants` runs on the returned state at the dispatcher |
| Observation | `catalogues.beneficials.maxActivePerField`, `beneficialReleases[].daysRemaining`, `enablingTool` |
| Ledger / NAV settlement | no posting on refusal; on success the expense posts once |
| Exact source symbols | `releaseBeneficials`, `beneficialReleasedToday`, `rejectedToolEnvelope`, `classifyToolError`, `postLedgerEntry`, `envelope` |
| Evidence class | source-verified; no runtime probe |

## Findings

- **BEN-W6 (Medium)** - an emptied lot blocks later releases; the only escape is an explicit stocked `lotId`.
- **BEN-W12 (High)** - a release after `close_period` throws a plain `TypeError` from `postLedgerEntry`, which `classifyToolError` maps to `HARNESS_ERROR` (harness fault) instead of a specific domain rejection such as `PERIOD_CLOSED`.
- **BEN-W17 (Low)** - `INSUFFICIENT_INVENTORY` does not identify the blocking lot or the recovery.

## Verdict

Failure modes and recovery: **Partial.** The cap, cash, crop, stand, duplicate and phase paths are specific and non-destructive. The emptied-lot dead end and the closed-ledger harness fault are the material exceptions. No refusal was exercised at runtime.
