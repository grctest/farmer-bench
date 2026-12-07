# Stage 1 - Orientation

Does the agent see which assets are pledged and their lien status?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Lender status lists pledged collateral | Yes | `src/farmbench/tools/registry/finance.ts:1372-1380` | source-verified |
| Each entry carries release/payoff flags | Yes | same | source-verified |
| Credit status exposes the pledge view | Yes | `src/farmbench/engine/credit.ts#creditPledgeView` (via `lat.md/finance.md:33`) | source-verified |

## Per-stage trace

- **Tool/schema**: `get_lender_status` (`phase:'*'`) returns `pledgedCollateral[]` with `{collateralId, valueCents, lienRelease, lienPayoff, pledged}` (`src/farmbench/tools/registry/finance.ts:1372-1380`).
- **Registration/availability**: registered in `financeToolEntries`; always available.
- **Handler**: reads `programsState.applications` for `COLLATERAL_PLEDGE_PREFIX` entries and resolves each value from live state.
- **Engine mutation**: none (read).
- **Scheduler/Night caller**: n/a.
- **Persisted state/invariants**: pledge/release/payoff are string markers in `applications`.
- **Observation/alert**: pledge state is also echoed in notices (`COLLATERAL_PLEDGED`).
- **Ledger/NAV**: `valueCents` is the asset value; released assets are excluded from advance headroom by `pledgedCollateralValueCents`.
- **Source symbol**: `src/farmbench/tools/registry/finance.ts#get_lender_status`.
- **Evidence class**: source-verified.

## What works

The agent can see each pledged id, whether a lien release exists and whether payoff has been posted, which is exactly what it needs to decide between `pay_off_lien` and `release_lien`.

## What is broken or missing

None found.

## Fix

None.
