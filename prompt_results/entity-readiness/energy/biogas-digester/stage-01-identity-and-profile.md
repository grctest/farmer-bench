# Stage 1 — Identity and profile

## Stage question

Is the digester a manure-to-energy facility with `DIGESTER_MIN_HEAD = 100`, `DIGESTER_CAPITAL_CENTS = 2,000,000`, `DIGESTER_ANNUAL_REVENUE_CENTS = 1,000,000` and `BIOGAS_REVENUE_IS_FLAT = true`, exposed with state-derived condition, head gate and settlement due date?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | Constants exported from `diversified-enterprises.ts`; `build_digester` and `get_enterprise_status` registered. |
| Reachable | Pass | source-verified | No prerequisite; status phase `*`. |
| Executed | Pass | source-verified | Constants read by `buildDigester`/`settleBiogasRevenue`. |
| Effective | Pass | source-verified | Capital and revenue stored on the digester record. |
| Observable | Pass | source-verified | `digesterStatus` publishes gate, condition, due day, lots. |
| Settled & durable | Pass (identity) | source-verified | Record persists in diversified state. |
| Repeatable | N/A | — | Static profile. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Minimum head 100 | `#DIGESTER_MIN_HEAD` line 262 | source-verified | Exact. |
| Capital 2,000,000¢ | `#DIGESTER_CAPITAL_CENTS` line 287 | source-verified | Exact. |
| Annual revenue 1,000,000¢ | `#DIGESTER_ANNUAL_REVENUE_CENTS` line 288 | source-verified | Exact. |
| Flat revenue declared | `#BIOGAS_REVENUE_IS_FLAT` line 301 | source-verified | `true`. |
| Status fields | `diversification.ts#get_enterprise_status` lines 506-544 | source-verified | `herdHead`, `requiredHead`, `gateMet`, `flatRevenue`, `annualRevenueCents`, `condition`, `settlementDueDay`, `digestateLots`, enabling tool. |
| Settlement due day | line 532 (`365`) | source-verified | Fixed annual cadence; the guard is per `yearIndex`, not per day. |

## Trace

`get_enterprise_status` → `extendedSystems.diversified.digesters[0]` → structure lookup by id → head sum from `state.livestock` → digestate lots from inventory → `digesterStatus`.

## Source-verified specifics and gaps

- Profile constants match the prompt exactly. The due day is a fixed advisory 365 rather than an anniversary of `installedDay`; the actual guard is `lastSettledYearIndex`, so this is a readout simplification, not a blocker.
- No gap in this stage.
