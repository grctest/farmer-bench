# 03 — Briefing mapping (`zoneBriefingAlerts`)

**Stage:** trace `zoneBriefingAlerts` to confirm the cause chain and severity
survive into the observation.

## Source trace

[`src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts`](/workspace/farmer-bench/src/farmbench/engine/realism/zone-observation.ts:53)
maps each `ZoneAlert` to an `AlertObservation`:

- `id`, `kind: 'event'`, `requires`, `enablingTool` pass through.
- `message` is `[<TYPE>] <alert.message> Cause: <causeChain joined with " <- ">`.
- `severity` maps `critical → critical`, `warn → medium`, `info → low`, and
  **`nativeSeverity` keeps the original word** so a `warn` is not lost as
  “medium”.
- `causeChain` is copied to the top-level alert *and* to `data.causeChain`;
  `zoneAlertType`, `zoneId`, `fieldId`, `herdId`, `cohortId` are copied into
  `data`.

The fan-in is live in
[`src/farmbench/engine/observe-views.ts`](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:7597)
(`const zoneAlerts = zoneBriefingAlerts(state)`), which feeds
[`src/farmbench/engine/observe.ts#buildObservation`](/workspace/farmer-bench/src/farmbench/engine/observe.ts:5509).
So the agent sees the alert on its next `get_observation` call, not only via
`get_zone_alerts`.

The neighbouring wake helpers (`criticalWakeAlerts`, `shouldWakeEarlyForAlerts`
and `quietDayHint`) are consumed by `clock.ts`, `phase-advance.ts`,
`phase-controller.ts` and `dispatcher.ts` — the same zone truth drives wake
and quiet-day behaviour.

## What the probes show

`probes/probe-02-alert-source-briefing.seed1.ts`:

- Source alert `ZONE_STRESS_ALERT:F-001:Z-01` (`severity: warn`) maps to a
  briefing alert with `severity: 'medium'`, `nativeSeverity: 'warn'`,
  `zoneAlertType: 'ZONE_STRESS_ALERT'`, and the exact 3-line `causeChain`.
- `messageIncludesCause: true` — the first cause line appears in `message`.
- Zero briefing alerts lost their `causeChain` or `nativeSeverity`.

`probes/probe-08-observation-integration.seed1.ts` (output in
`probes/probe-08-observation-integration.seed1.out`) calls `buildObservation`
on a stressed copy of seed 1 and finds:

```
id: "ZONE_STRESS_ALERT:F-001:Z-01"
kind: "event"
severity: "critical"
nativeSeverity: "critical"
zoneAlertType: "ZONE_STRESS_ALERT"
causeChain: ["zone Z-01 stress max=80%", "last scouted y0d5", "sensor noise preserved; only sensor-covered zones tighten reads"]
enablingTool: "scout_field"
data: { zoneAlertType, causeChain, zoneId: "Z-01", fieldId: "F-001" }
```

## Verdict

**PASS.** Cause chains, zone alert type and the native severity label survive
into the observation. The generic `severity` loss is mitigated by the preserved
`nativeSeverity`.

