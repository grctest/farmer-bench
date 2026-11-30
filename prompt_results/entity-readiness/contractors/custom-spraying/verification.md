# Verification — `spraying` (Custom spray)

Every stage was re-derived from current source. All verdicts are source-verified; no dispatcher, test-suite or model-provider run was performed.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Evidence labels.** `source-verified` = direct read of current `src/farmbench` at re-run time; `committed-artifact` = dated prior report, evidence of a claim but not proof of today's behaviour; `runtime-probed` = executed fixed-seed probe (none in this re-run); `historical` = superseded claim.

## Symbol-level verification

| Claim checked | Current source result | Evidence class |
| --- | --- | --- |
| `BASE_RATE_CENTS.spraying` / `PEAK_WEEK.spraying` / `BASE_POOL_CREW_DAYS.spraying` | `900` / `16` / `40` at `contractor-capacity.ts:60-99` | source-verified |
| `SEASON_SPREAD_WEEKS`, pool band, Gaussian share | 3, 0.85–1.15, Gaussian at `:85-175` | source-verified |
| `contractorRate` / `CONTRACTOR_RATE_CEILING_MULTIPLE` | `base×(1+1.5×booked²)` capped at 2.5× (`2250`) in `commercial-helpers.ts:13-29` | source-verified |
| `contractorQuotedRateCents` / `bookContractor` / `nextWeekWithCapacityFor` | Quote, 9-week scan, 0% refusal with next week (`contractor-capacity.ts:192-260,352-415`) | source-verified |
| `CONTRACTOR_CANCELLATION_PCT` / `cancellationPenaltyCents` / `reputationAdjustedContractorCapacityPct` | 0.25, locked-cost forfeiture seam, 0.8–1.2 capacity factor (`:102,440-498`) | source-verified |
| `CONTRACTOR_SERVICES` / `hireContractorToolEntry` / `getContractorMarketToolEntry` / `exportToolSchemas` | Id and tools registered once, provider-visible (`machinery.ts:400-423,151-160,1982-1988`; `registry.ts:181,807-819`) | source-verified |
| `availableToolsForState` / `externalLaborAllowed` | `hire_contractor` hidden when external labour disallowed (`registry.ts:727-729`; `labour-management.ts:154-156`) | source-verified |
| `runTick` / `buildObservation` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` | Tick system, observation slice, one ledger posting, payable liability, booking invariants (`tick.ts`, `observe-views.ts:2920-3192`, `hire-contractor.ts:1114-1126`, `scoring.ts:1192-1205`, `invariants-extra.ts:726-748`) | source-verified |
| prior dated reports | Dated before this re-run; consulted only for finding IDs and probe suggestions | committed-artifact |
| fixed-seed dispatcher behaviour | Not re-probed (no authorisation) | not re-probed |

## Resolved versus still reproducing

- Prior gaps listed in "Now-fixed items" were re-checked in current source and are **resolved**; they are not active findings.
- Every active finding above **still reproduces** against current symbols and line numbers.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — Low quote-surface/rounding drift remains; no High or Critical finding is open.
