# Stage 3 — Best time to engage (freshness, lag, fee visibility)

## Stage verdict

**Partially functional.** The agent can see the published lag, fee, freshness window and accuracy before paying, but no artifact is ever persisted, so "consume while fresh" has no enforcement point and a report can never actually go stale.

## Persona question

With `lagDays = 1` and `ADVICE_FRESHNESS_DAYS = 3`, can the agent see the lag/fee/freshness, request before a planned sale, and act while the report is fresh — and can a stale report be prevented from being treated as current?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice` source/topic; free preview returns `expiresAt`, `freshnessDays`, `sources[]` — `src/farmbench/tools/registry/info-advice.ts:84-102` | source-verified |
| Registration / availability predicate | phase `*` `info-advice.ts:51`; single entry `registry.ts:124` | source-verified |
| Handler | `lagDays` `info-advice.ts:157-161`; `stalenessMultiplier` `:186`; `observedAt` `:263`; `expiresAt`/`freshnessDays` `:264-265`; free branch `:97-98` | source-verified |
| Engine mutation | No freshness state; only `adviceVisits` `:249` | source-verified |
| Scheduler / Night caller | No due-day delivery (`tick.ts:26-43`); `addInfoDays`/`infoNotExpired` exist but no advice consumer (`info-state.ts:196,213`) | source-verified |
| Persisted state + invariants | `infoNetwork` seam `state/types.ts:226-236` has no advice artifact/expiry to validate | source-verified |
| Observation / alert | `expiresAt`/`freshnessDays` returned in envelope data only; no alert/deadline naming an advice expiry (`observe.ts:1669-1904`) | source-verified |
| Ledger / NAV settlement | Fee at `:205-224`; no value decay in NAV | source-verified |
| Exact source symbols | `ADVICE_FRESHNESS_DAYS`, `advisedLagDays`, `offsetInfoDays`, `addInfoDays`, `infoNotExpired` | source-verified |

## Full trace

**Public tool / action and exact schema.** The free call (`source` empty) already returns `freshnessDays: 3` and `expiresAt: addInfoDays(current, 3)` (`info-advice.ts:97-98`), plus every source's `costCents`, `lagDays`, `ownerHours`, `accuracy`, `bias` and `conflictOfInterest` (`:67-83`). So pre-purchase visibility of the trade-off is genuinely present. The paid call returns the same fields plus `lagDays`, `publishedLagDays`, `observedAt`, `expiresAt`, `freshnessDays` (`:261-265`). **Pass** on disclosure.

**Registration/availability.** Unchanged: one phase-`*` tool, reachable in morning/afternoon/evening (and reflection is dispatcher-narrowed, but that affects all tools equally). **Pass.**

**Handler.** `lagDays = advisedLagDays(source.lagDays, subscriptionRecords, current)` (`info-advice.ts:157-161`; helper `info-subscriptions.ts:178-188`). For the analyst with no lag-reducing subscription, `lagDays = 1`. It is used only in:
- `stalenessMultiplier = 1 + lagDays * 0.15` (`:186`), which widens the noise draw;
- `observedAt: offsetInfoDays(current, -lagDays)` (`:263`), which backdates the label;
- `expiresAt: addInfoDays(current, ADVICE_FRESHNESS_DAYS)` (`:264`), a label with no backing artifact.

`ADVICE_FRESHNESS_DAYS` is a constant at `info-advice.ts:41`. `infoNotExpired` (`info-state.ts:213`) and `compareInfoDates` (`:208`) exist and are used for subscriptions, but **no advice consumer calls them**. The observation is computed from current truth (`marketPrice` at the current day, `:143-146`) and returned synchronously (`:204,254-271`).

**Engine mutation / scheduler / Night.** No pending request, no due day, no expiry field. `runTick` (`tick.ts:80-106`) does not advance any advice state; there is nothing to expire. Therefore "best practice: request before a planned sale and act while fresh" cannot be executed as a game mechanic — the agent must hold the returned number in its own context, and there is no tool to re-read or validate it.

**Persisted state/invariants.** `infoNetwork` seam fields are enumerated in `state/types.ts:226-236`; none stores an advice observation or `expiresAt`. No invariant can be breached by advice becoming stale because advice is never stored.

**Observation/alert.** `expiresAt`/`freshnessDays` appear in the tool result envelope, not in `buildObservation`; no deadline or alert names an advice expiry, so a text-only agent is not reminded to act within three days. The `sales.marketing.adviceSignal` slice (`observe-views.ts:930-951`) has no freshness or value.

**Ledger/NAV.** The fee is charged in full at call time regardless of eventual use (`:205-224`); there is no depreciation or refund tied to freshness, which is correct accounting but means late consumption has no in-engine consequence.

## Positive and negative regression scenarios

- **Positive (target state):** On day D request analyst advice before a planned day D+1 sale; assert a persisted artifact with `observedDay = D`, `dueDay = D+1`, `expiresAt = D+3`; assert the agent cannot read the observation on day D but can on D+1; assert a sale referencing it on D+2 still succeeds and on D+5 is rejected as stale.
- **Negative (current truth):** Call on day D and assert `observedAt = D-1` while `data.observation.value` equals a function of day-D market truth (not day D-1); assert no state field holds `expiresAt`; assert `infoNotExpired` has no advice caller. After the fix, a stale-read attempt must return `STALE_ADVICE` without refunding the fee.

## Stage findings

MA-02 (High — lag is a label, no delayed delivery or freshness enforcement), MA-06 (Medium — no actionable freshness in observation). See [findings-and-fixes.md](findings-and-fixes.md).

## Historical note

Prior `agent-sales-readiness-v2/...` F-03 describes exactly this lag defect; **historical** ID lineage preserved, current status **source-verified**.
