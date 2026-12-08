# Findings and fixes — cross-domain-alert farmer

Severity-ranked. Evidence class `source-verified` = proved by reading the cited `file:line`; runtime not re-probed.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 4 |

## F06-1 (Low, source-verified) — uniqueness is enforced only in the prompt, not in `Observation.alerts`

- **File/symbol:** `src/farmbench/engine/observe.ts#buildObservation` (lines 3511-3519) vs `src/farmbench/providers/prompt.ts#selectPromptAlerts` (lines 275-291).
- **Why:** the engine merge concatenates `allAlerts`, `cashFlowAlerts`, `domainObservationAlerts`, `copperRiskAlerts` and sorts by priority but never de-duplicates by id. Duplicate ids (e.g. an id emitted by both a domain feed and the base alert list) survive in the `Observation` returned by `get_observation`. The prompt path later collapses duplicates (highest severity wins), so the model prompt is clean while the raw observation is not.
- **Exact fix:** de-duplicate in the engine merge (keep the highest `alertPriority`, then lowest id) so every consumer of `Observation.alerts` sees unique ids; keep the prompt-level collapse as a no-op.
- **Positive regression scenario:** two feeds emit id `X` at medium and low → one `X` at medium in `Observation.alerts`.
- **Negative regression scenario:** two distinct ids `X` and `Y` both remain.

Re-verified: merge at `src/farmbench/engine/observe.ts:3511-3519` still concatenates and sorts with no id de-duplication; prompt collapse still at `src/farmbench/providers/prompt.ts:275-291` (source-verified). Whether duplicate ids actually occur in a seeded run remains runtime-unproven ("runtime not re-probed"). Fix is valid as written.

## F06-2 (Low, source-verified) — `alertPriority` does not recognise severity `critical`

- **File/symbol:** `src/farmbench/engine/observe-alerts.ts#alertPriority` (lines 3518-3523).
- **Why:** it maps only `high`→0, `medium`→1, `low`→2, else 3. `isCriticalAlert` in prompt.ts:264-269 explicitly accepts a literal `critical`, so if any `AlertObservation` carried `severity: 'critical'` it would sort *last* (priority 3) in the observation merge and in the prompt ranking. Today no `AlertObservation` emits `critical` (the zone layer's `critical` is remapped to `high` in zoneBriefingAlerts, `src/farmbench/engine/realism/zone-observation.ts:41-46`), so this is latent.
- **Exact fix:** map `critical` to priority 0 as well: `if (alert.severity === 'high' || (alert.severity as string) === 'critical') return 0;`.
- **Positive regression scenario:** an alert with `severity:'critical'` sorts ahead of `low`.
- **Negative regression scenario:** `high`/`medium`/`low` ordering unchanged.

Re-verified: `alertPriority` still returns 3 for anything but high/medium/low (`src/farmbench/engine/observe-alerts.ts:3518-3523`); `isCriticalAlert` still accepts `critical` (`prompt.ts:264-269`); the zone remap is at `src/farmbench/engine/realism/zone-observation.ts:41-46` (citation path corrected - the file lives under `realism/`) (source-verified). Fix is valid as written.

## F06-3 (Low, source-verified) — prompt-level cap can bury a critical beyond the top 8

- **File/symbol:** `src/farmbench/providers/prompt.ts#truncatePromptToFloor` (critical alerts slice(0,8) at 436-452; `droppedWarnings` slice(0,8) at 399-413; deadlines slice(0,8) at 459).
- **Why:** the full (untruncated) prompt keeps every alert, but once the prompt is over budget only 8 critical alerts are shown in full; the rest are reduced to id/cause/deadline/enabling tool via `droppedCritical` (up to `MAX_DROPPED_CRITICAL_ALERT_IDS`). A critical from a late domain ranked 9th is resolvable but not fully visible.
- **Exact fix:** raise or make configurable the critical slice, or summarise all critical ids with their enabling tools.
- **Positive regression scenario:** 12 critical alerts → all 12 ids + enabling tools present in the truncated prompt.
- **Negative regression scenario:** ≤8 critical alerts → unchanged.

Re-verified: `maxObservationChars`-driven trim steps only run while over budget (`prompt.ts:860-868`), `criticalAlerts` slice(0,8) at `prompt.ts:436-452`, `droppedWarnings` slice(0,8) at `:399-413`, deadlines slice(0,8) at `:459`, `MAX_DROPPED_CRITICAL_ALERT_IDS = 8` at `:220` (source-verified). Fix is valid as written.

## F06-4 (Low, source-verified) — per-feed caps drop distinct alerts before the fan-in

- **File/symbol:** `src/farmbench/engine/observe-alerts.ts#capAlertsByPriority` (lines 3478-3493) with `MAX_PENDING_EXPIRY_ALERTS=4`, `MAX_BLACKLIST_BUYER_ALERTS=5`, `MAX_ELEVATOR_QUEUE_ALERTS=5`, `MAX_FORECAST_ALERTS=5`.
- **Why:** each capped feed sorts by priority then id and slices, so beyond the cap distinct low-priority alerts are dropped entirely; they never reach the merged list. This is priority-correct but is a "duplicates crowd out distinct" risk if a feed repeats ids.
- **Exact fix:** de-duplicate by id inside `capAlertsByPriority` before slicing, so the cap counts distinct alerts.
- **Positive regression scenario:** 4 duplicate ids + 3 distinct in a capped feed → 4 distinct retained.
- **Negative regression scenario:** no duplicates → unchanged slice.

Re-verified: `capAlertsByPriority` at `src/farmbench/engine/observe-alerts.ts:3483-3493`, constants at `:3478-3481`, used at `:2024`, `:2870`, `:2885`, `:2905` (source-verified). Fix is valid as written; note that fixing F06-1 at the merge does not fix this layer because the distinct alerts are already dropped before the merge.

## What works (not findings)

- Merge sorts by `alertPriority` so critical/high precede lower severity (observe.ts:3516-3519).
- No cap is applied to the merged observation alert list.
- Late-activating domains are always included: `domainObservationAlerts` is called unconditionally (observe.ts:3514).
- Zone alerts enter the fan-in through `zoneBriefingAlerts` (observe-views.ts:3390-3396) with cause chains preserved.
- Prompt-level `selectPromptAlerts` collapses duplicate ids with the highest severity winning (prompt.ts:275-291).

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| F06-1 | Confirmed | No id dedup at `observe.ts:3511-3519`; prompt collapse at `prompt.ts:275-291`; duplicate occurrence runtime-unproven |
| F06-2 | Confirmed | `alertPriority` (`observe-alerts.ts:3518-3523`) still ranks literal `critical` last; zone path citation corrected to `realism/zone-observation.ts:41-46` |
| F06-3 | Confirmed | Over-budget cap still 8 critical / 8 warnings / 8 deadlines (`prompt.ts:399-459`) |
| F06-4 | Confirmed | Per-feed cap still counts rows, not distinct ids (`observe-alerts.ts:3483-3493`) |

Confirmed 4, corrected 0 (one citation path fixed inside F06-2), invalidated 0, new 0. All findings stay Low; no new defect found in the fan-in slice. Runtime not re-probed.
