# Audit index — The body-condition and reserve farmer

**Prompt:** `prompts/scenario-prompts/66-body-condition-reserve-farmer.md`
**Strategy under test:** condition watcher — score body condition, trend its direction, keep feed/water above the mortality line through freezes and shortages, over one 365-day season, entirely through the public tool surface.

## Overall verdict

**Partially functional.**

- **Technical support:** **Partially functional.** The condition/reserve/mortality/recovery loop is wired end-to-end in current source (registry → handler → Night tick → observation → ledger/scoring → invariants), but two exposure/observability gates fail: the exported schemas of the two herd-mutation tools omit the herd selector, and standard `get_herd_status` never discloses shortage tiers or affected heads.
- **Economic viability:** **Not verifiable.** This is a source-only audit (no tests, no dispatcher probe, no live model). Source proves the *mechanisms* by which watching vs. neglect changes survival, production, cull value and NAV; it cannot prove a watched herd is profitable on seed 1 or any seed. The committed reference artifact records all three reference attempts as `profitable: false` (scoring.md §Evidence and counterfactual lanes) — dated evidence only, not proof of today's behavior.

**Runtime behavior was not re-probed** (no fixed-seed dispatcher probe; no `bun test`; no live model provider), per operator instruction. All findings are derived from current source/docs. Enabling-tool reference checks and schema introspection below are read-only source-derived calls, not gameplay probes.

## Evidence header

| Item | Value used for this audit |
|---|---|
| Seed | `1` (persona example; **not executed**) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts:233`) |
| Livestock detail | `individual` by default (`run-config.ts#resolveLivestockDetail` returns `'individual'`); `herd`/`cohort` reachable only through overrides. Standard vs. detail differences are called out per stage. |
| Horizon | 365 days / 1,460 ticks / 4 phases per day (`core/calendar.ts`, `engine/clock.ts#PHASE_WINDOWS`) |
| Opening scenario | FarmBench default opening farm from `engine/scenario.ts#buildStartingState` (herds carry `healthPct`, feed/water reserves, but **no** persisted `conditionScore` — see BC-05) |
| Evidence classes | `source-verified` (current files/symbols), `committed-artifact` (dated `docs/reference/**`, `lat.md/**`), `historical` (prior-audit claims), `runtime-probed` (none) |

## Stage documents

| Stage | Document | Stage verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partially functional |
| 2. Scoring | [02-scoring.md](02-scoring.md) | Fully functional (with low-severity consistency nit) |
| 3. Reserves | [03-reserves.md](03-reserves.md) | Partially functional |
| 4. Shortage tiers | [04-shortage-tiers.md](04-shortage-tiers.md) | Partially functional |
| 5. Mortality | [05-mortality.md](05-mortality.md) | Fully functional |
| 6. Recovery | [06-recovery.md](06-recovery.md) | Fully functional |
| 7. Profit | [07-profit.md](07-profit.md) | Not verifiable (mechanisms source-verified) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, positive/negative regression scenarios, and "Resolved since prior audit".
- [verification.md](verification.md) — what was and was not executed, symbol-to-claim map, evidence-class ledger.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| BC-01 | — | **Resolved since prior audit** | No `feed_livestock` registration/reference; herdStatus alerts name `manage_livestock` / `give_colostrum` / `get_observation`. |
| BC-03 | — | **Resolved since prior audit** | `cullValueCents` applies condition factor; `cull_livestock` passes persisted herd condition. |
| BC-04 | **High** | Open | `manage_livestock` / `manage_water` exported schemas omit `herdId`/`herd_id` (and water fill args); core top-up path is undiscoverable from the public schema. |
| BC-02 | **Medium** | Open (still present at current owner) | Standard `herdStatus` never exposes worst hunger/thirst tier or affected heads; detail-tier helpers have no live caller. |
| BC-05 | **Medium** | Open | `track_condition mode=start` seeds an empty BCS history on opening/bought herds, so the trend has no real score until the first Night. |
| BC-06 | **Low** | Open | BCS history records the pre-drift condition while `get_herd_status.conditionScore` publishes the post-drift value. |

Severity counts (open): **High 1, Medium 2, Low 1**; Critical 0. Resolved-from-prior-audit: 2.
