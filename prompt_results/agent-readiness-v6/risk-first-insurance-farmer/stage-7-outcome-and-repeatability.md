# Stage 7 — Outcome and repeatability

## Scope

Run the defensive loop through day 365, including a denied/late claim and an unmitigated incident, then verify solvency, result-code reachability, invariant durability, and a second policy/claim cycle. Report economic survival separately from technical support.

## Run frame

Seed `1` (target), ruleset `standard`, opening scenario `createRun` (year 0, day 1, morning), horizon 365 days. **No run was executed.** A fixed-seed dispatcher probe was not authorized, no live model provider was used, and no `bun test` was run.

## Verdict

**Not verifiable** for runtime outcome and repeatability. Source-level facts (below) establish what the engine *would* do and highlight three reachability/repeatability concerns, but cannot prove a seeded season reaches terminal state without harness faults.

## Economic result (separate)

**Not measured.** No seed-1 terminal NAV or profitability figure was produced. The generic reference baseline (`docs/reference/scripted-year-baseline.json`) is a different driver (crops script) and does not establish a risk-first persona result. `LIFECYCLE_DRIVERS` band for `risk_first_insurance` is `provisional-interim` 0.3×–2.0× opening NAV — a guardrail, not evidence.

## Technical support result (separate)

**Partially functional**, with four source-level blockers to a clean 365-day defensive cycle:

1. **Denied/late claim recovery (F-RF-01, High).** A crop-claim denial is produced only by `insuranceSettlementNight` on day 365 Night. The dispatcher then admits only read-only/`reflect` tools and the horizon blocks further days, so `appeal_insurance_denial` can never be called against a live denial inside the season. The "recover from a denied or late claim" branch of the loop is effectively unreachable in a 365-day run.
2. **Payable wall vs premium (F-RF-02, High).** `get_upcoming_obligations`/`Observation.cashFlow` understate the crop premium by its subsidy share; a defender funding exactly what the wall shows can go short on day 168.
3. **Late claim `rejected` status (F-RF-08, Low).** `INSURANCE_CLAIM_LATE` maps to a `rejected` tool status even though the claim was recorded; an agent that treats `rejected` as "nothing happened" may miss the adjuster hold/readiness state.
4. **Second cycle / repeatability (F-RF-05, F-RF-10).** Multi-year renewal is structured (year-scoped coverage, `coverageStartDay`, re-enroll on `salesClosingDay`), but the PP settlement recompute is disabled for hyphenated policy ids and non-acreage compliance filing days (`insurance_sales_closing`) are not year-scoped, so a year-1 filing is auto-satisfied by a year-0 marker.

## Source-level checks

| Check | Result | Evidence class |
|---|---|---|
| Terminal scoring uses one NAV authority and two bases | `computeNav` / `forcedLiquidationNav` share a single fold in `scoring.ts`; `scoreFarmRun` returns both | source-verified |
| Bankruptcy stops further mutation | `bankruptcyReason` is shared by dispatcher (`isTerminatedCallBlocked`), snapshots and `scoreFarmRun`; `BANKRUPT` rejection | source-verified |
| Insolvency recovery order and discharge | `liquidationPriority` 1..5 (cash, equipment, land, livestock, inventory), `debtDischarge` caps at owed, `insolvencyRecovery` sorts and walks | source-verified |
| Result codes are registered | All codes emitted by the stage 2–5 handlers resolve in `TOOL_RESULT_CODES`; `evaluateDisasterAid`/`evaluateExtendedProgram` codes are mapped to registered codes at the tool boundary (edge helper codes `RECOVERY_CAP_EXCEEDED`, `UNVERIFIED_DOCUMENT`, `LATE_NOTICE`, `CALLER_COST_REJECTED`, `PREAPPROVAL_REQUIRED` are not registered but are not surfaced by the tools as codes) | source-verified |
| Invariants bound the new state | `assertIncidentState`, `assertManureStorageState` etc. bound incident records; no new state seam was added for insurance/programs (all keyed in `programsState.applications`/`funds` + `scheduled`) | source-verified |
| Second policy and claim cycle | Second-year `enroll_insurance` is not blocked by year-0 policy (`coverageYearIndex` mismatch); claim re-report is allowed after renewal; `settledYear` resets per year | source-verified |
| Denied/late claim branch reachable in-season | **No** — denial produced only at day-365 settlement; mutation tools blocked after that (F-RF-01) | source-verified |
| Unmitigated incident branch reachable | `open_incident`/`respond_to_incident` callable; `advanceIncidentsNight` runs in `runNightDomainPasses`; missing a deadline produces a capped loss | source-verified |
| Fixed-seed 365-day terminal state | **Not executed** | not verified |

## Findings touched

- F-RF-01 (High), F-RF-02 (High), F-RF-05 (Medium), F-RF-08 (Low), F-RF-10 (Low).

## Not verified at runtime

- Solvency at day 365, terminal outcome class, harness-fault freedom, and a second-year cycle were not exercised. The prompt's requirement "including a denied/late claim and an unmitigated incident" cannot be satisfied in a single 365-day run because of F-RF-01.

