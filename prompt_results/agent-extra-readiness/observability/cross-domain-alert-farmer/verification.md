# Verification — cross-domain-alert farmer

## Fixed setup

- Seed 42 (probe would use `--seed 1`); current single ruleset; opening scenario "standard diversified farm"; horizon 365 days.
- Runtime: **not re-probed** (no dispatcher probe; no `bun test`/check chain/`lat` CLI).

## What was verified

- The fan-in concatenates and sorts alerts by `alertPriority` (observe.ts:3511-3519).
- `alertPriority` mapping (observe-alerts.ts:3518-3523).
- No post-merge cap at the observation layer.
- `domainObservationAlerts` is called unconditionally (observe.ts:3514).
- Zone alerts map severity critical→high / warn→medium / info→low and preserve cause chains (zone-observation.ts:36-52).
- Prompt-level dedup and truncation (prompt.ts:264-291, 399-468).
- Per-feed caps (observe-alerts.ts:3478-3493).

## What was not verified

- Whether duplicate ids actually occur across feeds in a seeded run (would need a probe).
- The real distribution of alerts over 365 days.
- That a late-domain critical outranks earlier warnings in a live run (source ordering proves it, a probe would confirm).

## Queries used (rg / grep, scoped)

- `buildObservation|zoneBriefingAlerts|Alerts\(` over `src/farmbench/engine/observe.ts`, `observe-views.ts`, `observe-alerts.ts`
- `MAX_OBSERVED_ALERTS|alertPriority|MAX_OBSERVED_NOTICES` over `src/farmbench/**/*.ts`
- `severity: 'critical'` over `src/farmbench/engine/**/*.ts`
- `zoneBriefingAlerts|buildZoneAlerts` over `src/farmbench/**/*.ts`
- Direct reads: `observe.ts` (3300-3529), `observe-views.ts` (3300-3629), `observe-alerts.ts` (3460-3546), `zone-observability.ts` (472-714), `zone-observation.ts` (1-124), `prompt.ts` (260-489).

## Evidence summary

| Claim | Class | Citation |
|---|---|---|
| Severity-ordered merge | source-verified | observe.ts:3516-3519 |
| No dedup at engine layer | source-verified | observe.ts:3511-3519 |
| Dedup at prompt layer | source-verified | prompt.ts:275-291 |
| `critical` not in alertPriority | source-verified | observe-alerts.ts:3518-3523 |
| Late domains always included | source-verified | observe.ts:3514 |
| Prompt critical cap 8 | source-verified | prompt.ts:436-452 |
| Live seeded behaviour | not re-probed | — |

## Enhancement pass

Re-verified all four Low findings against current source; runtime not re-probed
(fixed setup would be seed 42, current ruleset, "standard diversified farm",
365 days; no dispatcher probe authorized).

- F06-1: `observe.ts:3511-3519` (merge, no dedup) vs `prompt.ts:275-291` (prompt dedup). Confirmed.
- F06-2: `observe-alerts.ts:3518-3523`; `prompt.ts:264-269`; zone remap at
  `src/farmbench/engine/realism/zone-observation.ts:41-46` (path corrected). Confirmed latent.
- F06-3: trim steps run only over budget (`prompt.ts:860-868`); critical slice 8
  (`:436-452`), warnings 8 (`:399-413`), deadlines 8 (`:459`);
  `MAX_DROPPED_CRITICAL_ALERT_IDS = 8` (`:220`). Confirmed.
- F06-4: `capAlertsByPriority` `observe-alerts.ts:3483-3493`, constants `:3478-3481`,
  callers `:2024`, `:2870`, `:2885`, `:2905`. Confirmed.

Could not verify: whether duplicate ids actually occur across feeds in a seeded
run, the 365-day alert distribution, and late-domain critical ordering in a live
run - all need a dispatcher probe.

Queries used: `severity: 'critical'` over `src/farmbench/engine`;
`AlertObservation|severity` over `observe.ts`; `finalizeAlert|MAX_DROPPED_CRITICAL_ALERT_IDS`
over `observe-alerts.ts`; `MAX_DROPPED_CRITICAL_ALERT_IDS|MAX_PROMPT_ALERTS`
over `src/farmbench`; `domainObservationAlerts`; `zoneBriefingAlerts|zoneAlerts`
over `observe-views.ts`; `MAX_PENDING_EXPIRY_ALERTS|...|capAlertsByPriority`
over `observe-alerts.ts`.

Evidence summary: source-verified 4 (F06-1..F06-4); runtime-probed 0;
committed-artifact 0; historical 0. Dispositions: confirmed 4, corrected 0,
invalidated 0, new 0.
