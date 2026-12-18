# Stage 2 - Zero-fee access and real cost

Configuration: seed `1`, ruleset `realism_v1`, opening scenario `standard`, 365 days / 1,460 ticks. No runtime probe; source-verified arithmetic only.

## Question

Does `extension_bulletin` pass the cash gate at 0¢ without a subscription, while still charging 0.25 owner-hours and applying the 3-day lag? A "free" source that is truly costless is a finding against the published profile.

## Evidence matrix

| Claim | Evidence class | Evidence | Status |
|---|---|---|---|
| The cash gate is skipped when the marginal visit cost is 0 | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 488-498: `visitCostCents > 0 && cash < visitCost`; `advisedVisitCostCents` returns 0 for extension (no covering subscription, published cost 0) | Pass: a 0¢ read is admitted even with negative cash |
| No ledger posting occurs for a 0¢ read | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 628-647: `visitCostCents <= 0 ? state.ledger : postLedgerEntry(...)` | Pass |
| 0.25 owner-hours are charged | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 683-693 call `chargeAdviceHours(state, source.ownerHours)`; `src/farmbench/engine/market-advice.ts#chargeAdviceHours` adds hours to `wellbeing.workedHoursToday` and `infoNetwork.adviceOwnerHoursToday` | Pass |
| The 3-day lag is resolved from the source and used | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 539-544 (`advisedLagDays(source.lagDays, ...)`); `src/farmbench/engine/info-subscriptions.ts#advisedLagDays` returns 3 for extension (no covering subscription) | Pass |
| The lag scales staleness noise | source-verified | `src/farmbench/tools/registry/info-advice.ts` line 580: `stalenessMultiplier = 1 + lagDays * 0.15` (1.45 at lag 3) | Pass |
| The lag delays the decision-usable signal | source-verified | `src/farmbench/engine/market-advice.ts#makePendingAdviceRequest` `dueAt = addInfoDays(current, lagDays)`; delivered by `#advanceAdviceNight` | Pass for market topics only; weather/equipment topics stage nothing (EXT-05) |
| The owner-hour cap is a per-day budget | source-verified | cap reads `adviceOwnerHoursToday(state)` (`info-advice.ts` line 499), which is `max(wellbeing.workedHoursToday, infoNetwork.adviceOwnerHoursToday)`; only `wellbeing.workedHoursToday` is reset at Night (`src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick`, line 423) | **Fail**: the info seam is monotonic (EXT-02) |
| The cap agrees with the farm owner-hour authority | source-verified | advice uses literal `16` (`info-advice.ts` line 500); the farm uses `OWNER_OPERATOR_BANDS.maxHoursPerDay` = 12 from `src/farmbench/catalog/data/labour/labour.json` | **Fail**: two authorities (EXT-02) |
| The marginal visit cost is truly zero and no subscription is needed | source-verified | `advisedVisitCostCents` returns `covered ? 0 : sourceCostCents`; extension has no covering subscription and a 0 published cost | Pass |

## Full trace

- **Public tool/action and exact schema**: `get_advice` (see stage 1). Source-specific read: `{source: 'extension_bulletin', topic}`.
- **Registration and availability predicate**: one `infoAdviceToolEntries` entry, phase `*`, no gate.
- **Handler**: `infoAdviceToolEntries` invoke; `visitCostCents` (446-451), cash gate (488-498), owner-hour gate (499-510), `chargeAdviceHours` (683-693).
- **Engine mutation**: `extendedSystems.wellbeing.workedHoursToday += 0.25`; `extendedSystems.infoNetwork.adviceOwnerHoursToday = max(old) + 0.25`; `infoNetwork.adviceVisits += 1`; `adviceRequestKeys`; `adviceReads`.
- **Scheduler/Night caller**: `src/farmbench/runner/phase-advance.ts#advanceSessionPhase` -> `runTick` -> labor system `advanceOwnerWellbeingTick` resets only `wellbeing.workedHoursToday` at Night; finance `advanceAdviceNight` delivers pending signals.
- **Persisted state and invariants**: `wellbeing.workedHoursToday`, `infoNetwork.adviceOwnerHoursToday`, `adviceVisits`, `lastAdviceYearIndex`, `adviceRequestKeys`, `pendingAdviceRequests`, `adviceReads`. `src/farmbench/engine/state/invariants-extra.ts#assertAdviceState` only requires the seam counter to be finite and non-negative (lines 1552-1556); it has no upper bound and no day scope.
- **Observation/alert**: `observe.ts` info slice publishes owner hours and lag per source; `adviceAlerts` publishes expiry warnings.
- **Ledger/NAV settlement**: none (0¢). Owner hours are unpriced in the ledger (`src/farmbench/engine/labor.ts#OWNER_LABOR_COST_CENTS_PER_HOUR` = 0) and reach only wellbeing/capacity.
- **Exact source symbols**: `advisedVisitCostCents`, `advisedLagDays`, `chargeAdviceHours`, `adviceOwnerHoursToday`, `advanceOwnerWellbeingTick`, `OWNER_OPERATOR_BANDS`.

## Source-derived cost profile

- Cash per read: 0¢.
- Owner hours per read: 0.25 h. With the 16 h cap and a monotonic seam, at most 64 reads are possible in the whole run before `NO_OPERATOR`; the farm's own authority is 12 h/day.
- Lag: 3 days; staleness noise multiplier 1.45.

## Verdict

**Partially functional**: the zero-fee gate, real owner-hour charge and 3-day lag all exist, but the owner-hour counter is a lifetime counter, not a daily budget (EXT-02), and the lag has no delivery consequence outside market topics (EXT-05).
