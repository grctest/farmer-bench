# Verification - ancillary-dominance guard farmer

## Fixed setup

- Project: `/workspace/farmer-bench`, current working tree.
- Seed and horizon for any future probe: `--seed 1`, 365 days / 1,460 ticks.
- Ruleset: forced `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`).
- Opening: canonical `standard` (`src/farmbench/engine/state/opening-scenarios.ts:23`).
- Runtime: **not re-probed**.

## Verified (source-verified)

| Claim | Evidence |
|---|---|
| Phase cap table and reader | `src/farmbench/engine/ancillary-income.ts:21-26`, `:45-51` |
| Season cap and remaining | `ancillary-income.ts:33`, `:36-41` |
| Single-call cap helper | `ancillary-income.ts:71-79` |
| Dominance guard definition | `ancillary-income.ts:187-197` |
| Guard's only `src/` caller | `src/farmbench/tools/registry/finance.ts:2876` |
| Paid amount independent of the guard | `finance.ts:2892-2899` |
| Notice gated on `!dominanceBlocked` | `finance.ts:3046-3057` |
| Phase/season record written by the record path | `finance.ts:3069-3077` |
| Accept path caps without a phase counter | `src/farmbench/engine/custom-job-market.ts:390-412` |
| Accept path season total from its own rows | `custom-job-market.ts:390-401` |
| Guard not imported by custom-job-market | `custom-job-market.ts:11-17` |
| Capped call returns OK | `finance.ts:2931-2948`, `:3093-3120` |
| OK is an accepted status and clears failures | `src/farmbench/runner/dispatcher.ts:1612-1620`; `src/farmbench/tools/registry-types.ts:435-453` |
| Strike lockout semantics | `dispatcher.ts:1066-1067`, `:1248-1260`, `:1599-1603` |
| Exhausted cap early return | `finance.ts:2931-2948` |
| No ancillary observation | grep `ancillary` in `src/farmbench/engine/observe.ts` returns nothing |
| `get_owner_status` payload | `src/farmbench/tools/registry/observe.ts:1695-1710`; `wellbeing-system.ts:326-349`, `:389-426` |
| Notice code | `src/farmbench/engine/finance-system.ts:61` |
| No ancillary section in finance-night doc | `lat.md/finance-night.md` headings |

## Not verified

- Runtime cap behavior across a season, whether the caps actually bind before the season cap, and the cash totals.
- Any dispatcher output for the six findings.
- NAV attribution of ancillary income.
- Whether the dominance guard's notice is acted on by an agent.

## Queries used

```
rg "ancillaryDominanceGuard" src
rg "phaseAncillaryCapCents|cappedAncillaryIncomeCents|seasonAncillaryRemainingCents" src
rg "ancillary" src/farmbench/engine/observe.ts src/farmbench/engine/finance-system.ts lat.md
rg "recordedThisPhaseCents|customJobMarket" src
rg "failureCounts|lockedCalls|toolStatusForCode" src/farmbench/runner src/farmbench/tools
rg "CAPACITY_EXCEEDED|NO_WORK_EVIDENCE" src/farmbench/tools/tool-codes.ts
```
