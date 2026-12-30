# 02 — Scoring run: are NAV and outcomes produced by the authoritative function?

## Contract

- [[lat.md/scoring.md#NAV and outcomes]]: `scoreFarmRun` scores opening against terminal, always returns both bases, and bankruptcy forces the forced basis.
- `src/farmbench/engine/scoring.ts#scoreFarmRun` resolves `bankrupt` first (`bankruptcyReason(terminalState)`), then selects `holding` only for `completed`.

## Runtime evidence (seed 1)

### `probe-02-scoring-run.seed1.ts` (idle dispatcher year)

A deterministic seed-1 session that slept in 30-day chunks through the public dispatcher went bankrupt on day 327 (`lastWake.code = BANKRUPT`):

- outcome `bankrupt`, profitable `false`, profit `-17,935,803c`
- `openingBases`: holding `22,178,500c`, forced `17,426,350c`
- `terminalBases`: holding `6,669,447c`, forced `4,242,697c`
- policy-selected terminal = `4,242,697c` (forced), `policySelectedBasis.matches = true`
- both `openingBases` and `terminalBases` present

### `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`

A real scripted 365-day year completed:

- `completedYears = 1`, `ticks = 1460`, `finalHash = 2ec0a165899958757545e536b45c083de542fd4480fc8d599d531d7443bcfe7d`
- outcome `completed`, profitable `false`, profit `-13,109,562c`
- opening `22,178,500c`, terminal `9,068,938c` (holding) with `terminalBases.forced = 6,447,502c`
- both bases carried; terminal uses holding for `completed`.

## What works

- The authoritative function is genuinely used by `scoreFarmRun` callers (`run-store.ts`, `attempt.ts`, `scripted.ts`, `facade` snapshot scoring).
- Both bases are always produced and the policy-selected basis tracks the outcome, including bankruptcy overriding a caller-supplied `completed`.
- An agent-visible `get_nav_breakdown` reports both bases.

## What is broken

- `get_nav_breakdown` does not equal the authoritative scoring function: on seed 1 it returns a holding total of 22,102,280c vs 22,143,014c from `scoreFarmRun` (probe-01). It omits the opening state, so `environmentalQualityBreakdown`'s `herdConditionCents` uses the no-opening fallback pricing.

## Fix

- Thread the immutable opening state into `getNavBreakdown` (`src/farmbench/tools/registry/observability.ts`) so the tool's `holding`/`forced` sections match `scoreFarmRun`.

