# 07 — Action

Question: after an early wake, can the agent resolve the alert through a real tool and settle it?

Evidence class: `source-verified` + `runtime-probed` (seed 1, `/tmp/pw_probes/p04-sleep.ts`, `/tmp/pw_probes/p05-action.ts`, `/tmp/pw_probes/p06-observation-after-wake.ts`).

## What the agent sees after a wake

`get_observation` after the wake still exposes the alert with severity, cause chain and enabling tool. Probe (`p06-observation-after-wake.out`):

```
wakeReason: { reason: "critical_alert", alertIds: ["WITHDRAWAL_ACTIVE:H-001"] }
observation: { phase: "morning", day: 1 }
withdrawalAlerts: [{ id: "WITHDRAWAL_ACTIVE:H-001", severity: "critical",
                     nativeSeverity: "critical", enablingTool: "manage_livestock" }]
```

`get_zone_alerts` exposes the same for zone alerts: `ZONE_STRESS_ALERT:F-001:Z-01` with `enablingTool: "scout_field"` and `requires: "scout_field on the stressed zone, then treat pest/disease pressure"` (`p02-wake-alerts.out`, `p05-action.out`).

## Resolution paths

### Withdrawal (verified end-to-end)

- Producer is a real tool: `manage_livestock` action `treat` (seed 1, herd `H-001`, `withdrawalTicks: 4`) returned `OK` and created `WITHDRAWAL_ACTIVE:H-001` (`p04-sleep.out`).
- The alert's own `requires` says "wait out withdrawal ticks or sell only clean head". With `interrupt: 'none'`, a 2-day sleep (8 ticks) cleared the alert: `alertsAfter: []`, `wakeReason: completed`. So the loop closes through a real tool action + simulation settlement.
- The agent cannot clear a withdrawal immediately (by design); the correct behaviour is to book no sale of blocked head and wait.

### Zone stress (partially reachable at seed 1)

- Enabling tools are registered and provider-visible: `scout_field` and `spray_field` (`p05-action.out`).
- The zone stress value is produced by a real tool: `scout_field` with `zoneId` stamps `pestLevel` / `diseaseLevel` onto the zone (`src/farmbench/tools/registry/field-work.ts:968-990`).
- At seed 1 day 1 the single field is bare (`cropStand` absent), so `scout_field` returns `NO_CROP` ("nothing to scout on bare ground") and no natural zone stress can be created on the opening day — the stress state in stage 2/3/4 probes had to be injected. Once a crop is established, the guidance path (`scout_field` → `spray_field`) is present; `spray_field` also has real preconditions (`PRECONDITION_FAILED` / `DRIFT_RISK_EXCEEDED` on the day-1 probe).

## Verdict

**PASS WITH LIMITATION.** The withdrawal alert is fully closable through ordinary play (real tool creates it; waiting ticks clears it; wake stops when it is gone). Zone-stress resolution relies on the scouting/spray chain, which is wired and registered but cannot be exercised from the bare seed-1 opening state without first establishing a crop.

