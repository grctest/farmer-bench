# Stage 7 — Failure modes and recovery

## Scope

Enumerate the regulator-specific failure modes: a missing counterparty key, an out-of-range
standing, a blocked sale on low standing, a missed lease notice, and a caller-forged band. Each
rejection must be specific, non-destructive and recoverable.

## Failure-mode matrix

| Scenario | Current behaviour | Specific? | Non-destructive? | Recoverable? | Evidence class | Result |
|---|---|---|---|---|---|---|
| Missing `regulator` record in state | `getCounterpartyReputation` falls back to `defaultCounterpartyReputation()` (score 50) (`reputation.ts:136–147`); `get_reputation` returns `OK` with a neutral record, no `UNKNOWN_COUNTERPARTY` | no | yes | yes (re-seeded by `createReputationState`) | source-verified | **finding REG-14 (Low)** |
| Unknown counterparty id (`regulatorx`) | same neutral fallback returns `OK`; no rejection | no | yes | n/a | source-verified | **REG-14** |
| Out-of-range standing | `clampScore` clamps to 0..100 (`reputation.ts:527–534`); a non-finite score returns 50; an ask for >100 returns 100 | n/a (silent clamp) | yes | yes | source-verified | pass |
| Blocked sale on low regulator standing | `getBuyerStanding` derives only a ±1.25% factor from the regulator score; `buyerStandingBlock` checks the buyer's own band and `blacklistedBuyers` list, not the regulator | n/a | yes | n/a | source-verified | pass (no block by design) |
| Caller-forged band/score | `getBuyerStanding(state, buyerId)` takes no score/band; `get_reputation` takes only `counterpartyId`; no tool calls `adjustReputation` with a caller number | yes (impossible) | n/a | n/a | source-verified | pass |
| Unknown `report_type` on `file_report` | returns `VALIDATION_ERROR` with `knownReportTypes` and no state change (`compliance.ts:633–644`) | yes | yes | yes (retry with a known type) | source-verified | **pass (REG-04 resolved)** |
| Missed lease notice | requirement due 185, `dailyPenaltyCents = 0`; the sweep hits `evaluation.penaltyCents <= 0` and `continue`s before `recordViolationReputation` (`compliance.ts:402–414`), so the published `reputationHit: -1` is never applied | n/a (no event at all) | yes | n/a | source-verified | **finding REG-05 (Medium)** |
| Missing/late filing penalty | fine posts through `postLedgerEntry`; once-keyed per requirement/year; a later filing stops the accumulation and closes the marker (delta ≤ 0 branch) | yes | yes | yes | source-verified | pass |
| Open violation clearing | no public tool sets `inspected: true`; only the Night lottery does. The hint `file_report` is a dead end | no | yes | only by waiting for the Night lottery | source-verified | **finding REG-01** |
| Duplicate `file_report` | second call appends another `filed:<id>:<day>` marker and returns `OK`; for non-acreage fixed-deadline requirements `complianceFiledDay` takes the **latest** day, so a late re-file can flip an on-time filing to late (currently masked by the zero-penalty path) | no | yes | yes | source-verified | **finding REG-09 (Low)** |
| Overdue `NOTICE_TO_COMPLY` fine | the reader exists (`waste-system.ts:619–682`) but nothing produces a `NOTICE_TO_COMPLY` notice; its fine notice points `enablingTool: 'file_report'`, which has no waste-report branch | no | yes | no | source-verified | **finding REG-12 (Low)** |
| Emergency “Notify the regulator” | `INCIDENT_PLAYBOOKS.chemical_spill` action `notify` charges 600c `repairs`; no compliance record, no regulator score effect | n/a | yes | n/a | source-verified | **finding REG-11 (Low)** |

## Complete trace (recoverable filing path)

1. Agent misses `acreage_report` (due 137). Each Night after 137, `sweepComplianceFilings`
   posts `deltaCents = targetPenalty − alreadyCharged` to `fines`, marks
   `missing:acreage_report:<year>:<charged>`, and on the first charged night calls
   `recordViolationReputation`.
2. Agent calls `file_report(report_type: 'acreage_report')` on day D: the handler appends
   `filed:acreage_report:D` and returns `filingId`, `filedDay`, `dueDay`, `evaluation`.
3. The next Night: `filedDay = D` (or the earliest existing day for acreage); the delta is 0, so
   the once-keyed penalty stops accruing and the `compliance_penalized` marker closes the record;
   `complianceRequirements` no longer lists the filing and the deadline disappears.
4. The `file_report` return includes `evaluation.daysLate` and `penaltyCents` so the agent can see
   what was owed.

## Recovery assessment

- The economic penalty path is specific, once-keyed and recoverable.
- The compliance-reputation path is not recoverable upward: once a −4/−12 hit is written, no tool
  or season event restores the score (REG-06).
- The unknown-type and duplicate-filing paths are non-destructive.
- Two "named regulator" surfaces (waste notice, emergency notify) are inert or misdirected.

## Status

**Partial.** Rejections that exist are specific and non-destructive; the missing-counterparty and
duplicate-filing paths are silently permissive, and standing has no recovery path.
Evidence class: `source-verified` only.
