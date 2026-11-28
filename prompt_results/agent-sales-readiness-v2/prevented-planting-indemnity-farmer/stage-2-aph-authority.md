# Stage 2 — APH authority — prevented-planting indemnity farmer

**Verdict: Partially functional. Evidence: source-verified.**

The documented 4–10 year APH average with replacement backfill must be the authority for the guarantee; a caller-supplied yield must not inflate it.

## Evidence matrix

| Gate | Symbol | Current source | Evidence |
|---|---|---|---|
| Helper exists | `engine/insurance-engine.ts#aphYieldFromHistory` | Lines 261–299: 4-year minimum, 10-year cap, finite/non-negative validation, replacement backfill, 3-dp rounding | source-verified |
| Live caller | repository-wide symbol search | **No caller**; the only match is the definition at `insurance-engine.ts:261` | source-verified |
| Enrollment authority | `tools/registry/insurance.ts` | Caller `aph` is placed in `ignoredArgs` (`:187–192`); policy APH is `profile.aphBuPerAcre` (`:218`) | source-verified |
| Guarantee | `engine/insurance-engine.ts#insuranceGuaranteeCentsPerAcre` | Recomputed from stored `policy.aph * coverageLevel * projectedPriceCents` (`:219–225`) | source-verified |

## Trace

- **Exposed:** enrollment tool is registered; caller `aph` is ignored (anti-mint guard intact).
- **Reachable / executed:** a correct agent can enroll, but no tool or Night pass appends completed-year yields to a policy.
- **Effective:** the averaged-history mechanic never reaches settlement; the guarantee is authority-bound to a catalog scalar, not to realised yield history (INS-01).
- **Observable:** no APH source is disclosed (INS-02).
- **Settled / durable:** policy APH persists on `state.insurance.policies`; no history seam is written at the year boundary.
- **Repeatable:** repeat enrollment is blocked by duplicate `policyId` (`ALREADY_FILED`), so history cannot accumulate.

## What works
Caller forgery is impossible: `aph`, `projectedPriceCents`, `premiumRate` and `subsidyPct` are ignored and echoed in `ignoredArgs`. The helper itself implements the documented math correctly.

## What is broken or missing
INS-01 (High) — a documented, tested-looking authority is dead code. This is a misleading-capability defect, not a money mint.

## How to fix
Persist `yieldHistory: number[]` on `InsurancePolicy`; append each completed crop year's realised yield at the year boundary; call `aphYieldFromHistory` in the live renewal/enrollment path with `{ minimumYears: 4, maximumYears: 10, replacementYield: profile.aphBuPerAcre }`; keep caller `aph` ignored.
