# Findings and fixes — storm outage automation

Ranked by severity. Evidence class in brackets. Seed 42 / standard diversified
farm / 365 days; runtime not re-probed.

## H1 [High, corrected] Profit lens is a one-day power proxy

- Evidence: source-verified. `get_power_status` reports only the current power state, last night's executions and a fixed hazard note (`src/farmbench/tools/registry/operations.ts:855-879`); `powerSystemSummary` likewise exposes current booleans (`src/farmbench/engine/power-system.ts:743-751`).
- Corrected: `powerSystemSummary` no longer exists in current source; the symbol at the cited range is `powerLoadSheddingPolicy` (`src/farmbench/engine/power-system.ts:741-756`). `get_power_status` also exposes `lowReserveAlert`, the export quote and a standalone-surplus estimate (`operations.ts:858-890`), so "only the current power state" is too broad - the finding stands as "no multi-day/season outage-cost projection".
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
- Re-verified: `src/farmbench/engine/power-system.ts:249-305` and `src/farmbench/tools/registry/operations.ts:783-819` (source-verified). The "cap extensions to the original cause" part of the fix is already implemented: an `extend` keeps the prior cause (`power-system.ts:278-283`). Remaining gap is disclosure in the schema/description and the silent override of a caller-supplied `cause` (no `ignoredArgs` when the prior cause is a known cause).

## L1 [Low] `powerAvailable` is true when no power seam exists

- Evidence: source-verified. `if (power === undefined) return true` (`src/farmbench/engine/power-system.ts:215-217`).
- Why: before any outage is reported (which creates the seam) automation always reports powered, so a fresh farm cannot observe `power_unavailable`. This is a deliberate neutral default but can mislead an agent into thinking backup is configured.
- Exact fix: in `get_power_status`, when `power === null`, return `backupConfigured: false` and note that availability is a neutral default rather than a verified generator.
- Positive regression: fresh farm reports `backupConfigured: false`.
- Negative regression: after `installGenerator`, reports `backupConfigured: true`.
- Re-verified: `src/farmbench/engine/power-system.ts:215-224` (source-verified) - the no-seam branch still returns `true`; `get_power_status` returns `available: powerAvailable(state)` with `power: null` on a fresh farm (`operations.ts:858-863`).

## Enhancement pass summary

- H1 Corrected (High unchanged): claim stands, but `powerSystemSummary` is gone - current owner is `powerLoadSheddingPolicy` (`power-system.ts:741-756`) - and the tool does expose reserve/export reads beyond current booleans.
- M1 Confirmed; part of the proposed fix (preserve the original cause on extend) is already implemented at `power-system.ts:278-283`.
- L1 Confirmed (`power-system.ts:215-224`).
- Counts: confirmed 2, corrected 1, invalidated 0, new 0.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| H1 | High | OPEN | `tools/registry/operations.ts:855-890` still reports only current power state, reserve alert, export quote and standalone surplus; `powerLoadSheddingPolicy` (`power-system.ts:741-756`) publishes current state only. No multi-day/season outage-cost projection. No register fix. |
| M1 | Medium | OPEN | `report_grid_outage` still forwards `extend` (`operations.ts:794-795`) without documenting it (`:787-788`); the bound is still `min(MAX_OUTAGE_DAYS, max(priorRemaining, days))` (`power-system.ts:284-286`). Cause preservation on extend is already implemented (`:278-283`). |
| L1 | Low | BY-DESIGN | `power-system.ts:215-217` returns `true` when no power seam exists - a deliberate neutral default (grid assumed up). Residual: `get_power_status` (`operations.ts:858-863`) does not distinguish "no backup configured" from verified availability. |
<!-- closure-pass:end -->
