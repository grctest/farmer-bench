# Verification — Custom planting (re-run 2026-11-28)

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only; no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Evidence classes: **source-verified** (direct read of current `src/`), **committed-artifact** (dated prior report, not proof of current behavior), **runtime-probed** (none — no public-dispatcher probe was authorized), **historical** (superseded claim). Source-derived arithmetic can prove an impossibility but cannot prove a dispatcher path succeeds. No `bun test`, check chain or live provider was run.

## Evidence labels applied

| Label | Use in this folder |
|---|---|
| source-verified | Every trace row, constant and finding re-read from current `src/farmbench` at audit time. |
| committed-artifact | Prior dated audit reports, cited only as history; not proof of current behavior. |
| runtime-probed | None. No public-dispatcher probe was authorized. |
| historical | Superseded claims listed under Now-fixed. |

## What is verified

- Service id `plant` is in `CONTRACTOR_SERVICE_IDS`; base 3200c/acre, peak week 6, spread 3, pool 30 crew-days, ceiling 8000c/acre are the values actually used (contractor-capacity.ts:32-99; commercial-helpers.ts:13).
- The hire tool is exposed once, provider-visible, gated by `externalLaborAllowed`, and reaches `bookContractor` and the Night settlement path.
- Rate and reputation arithmetic is source-derived: `contractorRate` and `reputationAdjustedContractorCapacityPct` are single authorities.
- Every open finding was re-verified against current source; resolved findings are labelled NOW-FIXED and excluded from the open count.

## What remains unproved

- No fixed-seed 365-day dispatcher run was executed: runtime success, guard-path survivability and economic viability are **Not verifiable** from source alone.
- The reference rate (3200c/acre base, 8000c/acre ceiling) does not establish entity profitability for any seed.

## Scope compliance

No source, test, catalog, configuration, `lat.md/`, prompt or golden/reference artifact was modified. Only the assigned deliverable folder was written.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — No High or Critical finding is open; planting-gate gaps remain Medium.
