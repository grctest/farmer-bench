# Alert ceiling

**Verdict: GUARDED (severity-ranked, reported).** The 25-alert cap keeps the highest-severity rows and discloses what was dropped.

## Design intent

[[lat.md/remediation-state.md#Agent observability]]: "`buildDayPrompt` keeps the highest-severity alerts, deduplicates by id and reports dropped counts." The prompt expects "no more than the documented number of critical alerts and deadlines may be dropped."

## Source trace (source-verified)

- `src/farmbench/providers/prompt.ts:178` `MAX_PROMPT_ALERTS = 25`.
- `src/farmbench/providers/prompt.ts:230-246` `selectPromptAlerts(alerts)` sorts by `alertPriority(left) − alertPriority(right) || byId(left, right)`, dedups by id with the highest-severity row winning, and returns `{ranked, unique, duplicates}`.
- `:391-395` `alertRanking` is applied to `observationForPrompt`, so the severity order is in place **before** any trimming.
- `:618` `currentObservation = observationForPrompt`; `:488-496` the `alerts` trim step keeps `value.alerts.slice(0, MAX_PROMPT_ALERTS)` and accumulates `alertsDropped` and `criticalAlertsDropped`.
- `:656` both counts are emitted in the prompt window metadata when nonzero; `:61-63` declares the fields.
- `:303-329` the hard-floor path keeps at most 8 critical alerts from the severity-ranked array.

## Observed state changes / rejection codes (source-derived)

- Flooding with >25 alerts: the first 25 ranked unique alerts survive; each dropped critical alert is counted in `criticalAlertsDropped` and reported. No silent drop.
- Duplicate ids collapse before the cap, so an attacker cannot consume all 25 slots by repeating one id.
- This is a prompt-only projection: canonical `state.notices`/`state.alerts` are unchanged; no tool rejection code is involved.

## Assessment

Pass for the severity ceiling. `needs runtime confirmation` for the actual rendered alert list on a flooded seed-1 state.
