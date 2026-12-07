# Findings and fixes — storm outage automation

Ranked by severity. Evidence class in brackets. Seed 42 / standard diversified
farm / 365 days; runtime not re-probed.

## H1 [High] Profit lens is a one-day power proxy

- Evidence: source-verified. `get_power_status` reports only the current power state, last night's executions and a fixed hazard note (`src/farmbench/tools/registry/operations.ts:855-879`); `powerSystemSummary` likewise exposes current booleans (`src/farmbench/engine/power-system.ts:743-751`).
- Why: outage cost is a multi-day accumulation (fuel + skipped work), but the agent can only see today. It cannot compare generator capacity, fuel reserve or automation backup investment against expected season loss, so continuity decisions are blind.
- Exact fix: add a read-only projection (e.g. `project_outage_cost`) that composes `stormOutageDays`, `generatorNightFuelLitres`, fuel price, installed automation load and a catalog outage probability into expected cents lost, and surface `outageDaysRemaining`, `fuelNightsRemaining` and `projectedSeasonOutageCostCents` in `get_power_status`.
- Positive regression: an outage with no generator projects a large season cost; with a generator it projects only fuel cost plus residual.
- Negative regression: grid up with full fuel projects near-zero cost.

## M1 [Medium] `report_grid_outage` can extend an active outage up to 30 days

- Evidence: source-verified. With `extend=true`, `outageDaysRemaining = min(MAX_OUTAGE_DAYS, max(priorRemaining, days))` (`src/farmbench/engine/power-system.ts:284-286`); the tool forwards `extend` (`tools/registry/operations.ts:794-795`) but its description does not mention it (`operations.ts:787-788`).
- Why: repeated calls can keep the grid down for weeks, and an agent that does not read the result may not realise it extended the outage. The bound limits but does not prevent this. (The prompt rated this High; it is downgraded here because it needs an explicit flag and the remaining days are returned in the result.)
- Exact fix: document `extend` in the tool schema, require a `cause` and echo `previousOutageDaysRemaining` vs `outageDaysRemaining`, and cap extensions to the current outage's original cause.
- Positive regression: `extend=true` on a 2-day outage with `days=5` reports 5 and discloses the increase.
- Negative regression: `extend=false` still returns `PRECONDITION_FAILED` while down.

## L1 [Low] `powerAvailable` is true when no power seam exists

- Evidence: source-verified. `if (power === undefined) return true` (`src/farmbench/engine/power-system.ts:215-217`).
- Why: before any outage is reported (which creates the seam) automation always reports powered, so a fresh farm cannot observe `power_unavailable`. This is a deliberate neutral default but can mislead an agent into thinking backup is configured.
- Exact fix: in `get_power_status`, when `power === null`, return `backupConfigured: false` and note that availability is a neutral default rather than a verified generator.
- Positive regression: fresh farm reports `backupConfigured: false`.
- Negative regression: after `installGenerator`, reports `backupConfigured: true`.
