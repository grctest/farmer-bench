# Prompt: Owner hours and ancillary income

Audit one narrow systems lens: off-farm wages and custom-work income must respect the published owner-hour limit, while owner fatigue remains an operational workload signal rather than a personal-life simulation.

## 1. Read the design docs first

Read `lat.md/enterprise-economics.md#Ancillary income`, `lat.md/community-welfare.md#Owner work capacity`, and the relevant finance and tool-plumbing sections. Treat them as intent, then verify every claim against current source.

## 2. Adopt the scenario

Choose and record a fixed seed, ruleset, opening scenario, and horizon. Use the public tool surface for any authorized probe; otherwise mark runtime behavior as not re-probed. Do not invoke a live model provider without explicit operator authorization.

## 3. Trace the income path

1. **Discovery** — confirm `get_owner_status` exposes workload and hours and `record_ancillary_income` is provider-visible.
2. **Wage settlement** — trace `record_ancillary_income` through `offFarmWageCents` and verify accepted hours/rate settle once.
3. **Hour conflict** — trace `ownerHourConflict`; a request beyond the published owner-hour allowance must be rejected without posting income.
4. **Custom-work parity** — confirm the same hour bound applies before a custom-work settlement and that completed-work evidence remains required.
5. **Season and phase caps** — verify caps truncate income through the documented ledger path and remain visible to the caller.

For each step record the exact schema, registry/availability predicate, handler, state mutation, ledger posting, observation, invariant, and evidence class.

## 4. Source anchors

Verify `src/farmbench/engine/ancillary-income.ts#ownerHourConflict`, `#offFarmWageCents`, and `#cappedAncillaryIncomeCents`, plus the live `record_ancillary_income` handler in `src/farmbench/tools/registry/finance.ts`. Do not assume owner illness, injury, disability, or lifecycle state changes wage eligibility.

## 5. Scope guardrails

Owner hours and fatigue are operational constraints. Owner household costs, personal health, retirement, succession, and death are out of scope. Worker injury and illness remain staffing constraints for hired labor, not owner-life mechanics.

## 6. Deliverable

Report source-verified findings separately from runtime evidence, with the exact source symbol and a positive and negative regression scenario for each finding.
