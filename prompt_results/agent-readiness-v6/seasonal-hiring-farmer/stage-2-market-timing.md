# Stage 2: market timing (seasonal-hiring, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `hire_worker action=hire` | `tools/registry/labor.ts#laborToolEntries` | M/A/E, aliases for role/index/phase/skill/wage/reliability | source-verified |
| Executed | candidate selection | `hireMarketPoolSize`, `hireMarketCandidate`, seeded week/phase selection (`engine/labour-management.ts`) | unique worker ids, headcount cap | source-verified |
| Effective | `hiringCostCents` | `engine/labour-management.ts`; premium at `tools/registry/labor.ts:569` | ledger hiring cost | source-verified |
| Reachable (gap) | caller overrides | `tools/registry/labor.ts:501-534`: skill capped at weekly max, but `reliabilityScore` and `noShowProb` taken from caller within `[0.6,0.98]` and `[0,0.4]` | no market ceiling on those two | source-verified |

## Trace

`invokeTool` → `laborToolEntries` → hire handler selects a seeded candidate by `index`, applies `hireSurgeMultiplier` and `hiringCostCents`, posts the cost to the ledger, and guards duplicate ids/headcount with cash rollback on failure. Skill is capped to the selected week's ceiling, but reliability and no-show probability are accepted from the caller and only range-checked (`:512-534`), while the desperation premium applies only below reliability 0.85 (`:569`). An agent can therefore declare 0.98 reliability and 0 no-show at base cost — H-02 (High). Omitting the fields binds the seeded candidate, but supplying them defeats the trade-off.

Finding link: [H-02](../findings-and-fixes.md#h-02--reliability-and-no-show-odds-are-caller-authored-without-a-market-ceiling).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) H-02 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`.
Changed files: `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/labour-compliance.ts`. Historical stage analysis above is retained; no runtime probe was run.
