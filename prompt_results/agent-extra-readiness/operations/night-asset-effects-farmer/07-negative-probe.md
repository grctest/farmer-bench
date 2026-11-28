# Negative probe — cut power / lapse service

**Audit lens:** night asset effects farmer  
**Stage verdict:** Works (effect stops), telemetry misleading  
**Evidence:** source-verified

## What the design promises

Prompt section 3.7 asks that cutting power or letting service lapse stop the effect and avoid double wear.

## What I checked against current source

- Cut power → `power_unavailable` record and no `executeAutomationAsset` call (`automation.ts:601-615`) (source-verified).
- No enabled rule → `no_enabled_rule` record and no execution (`automation.ts:589-599`) (source-verified).
- Scheduler still emits `AUTOMATION_EXECUTED` for those refusals (`scheduler/index.ts:1870-1877`) (source-verified).

## Verdict

Works (effect stops), telemetry misleading.

## Related findings

F1
