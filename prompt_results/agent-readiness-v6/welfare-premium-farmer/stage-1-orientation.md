# Stage 1 — Orientation — welfare-premium farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**. Parameters (not probed): `--seed 1`, `standard`, default opening scenario, 365 days / 1,460 ticks.

## Evidence matrix

| Public tool / action | Registration & availability | Handler → engine mutation | Observation / recovery | Evidence class |
|---|---|---|---|---|
| `get_welfare_report`, `get_herd_status`, `manage_livestock action=inspect` | `tools/registry/observe.ts`, `tools/livestock/registry-livestock.ts`, `*` | `engine/livestock-welfare.ts#welfareBand/#farmWelfare/#farmMeetsWelfareStandard/#transportWelfare` | herd/farm scores, bands, premium multipliers, care ages, neglect, housing, transport readiness; buyer-standard flag and premium share persisted signals | source-verified |

## Complete trace

Reads derive buyer-standard flag and premium from the same persisted welfare signals. No stage-1 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
