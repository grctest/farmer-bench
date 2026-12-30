# Gate: Executed

**Status: Pass (source-verified) — with changeover/calibration caveats SPRAY-08/09.**

`spray_field` → `createSprayWorkOrder` → `createOperationWorkOrder` → `maybeActivateCropWorkOrder`;
activation re-checks label, PPE, REI and qualifications; scheduler `operatorQualifiedForOperation`
re-qualifies every tick; completion routes through `crop-completion.ts` →
`crop-operations.ts#applySprayWorkOrder`; Night runs `runNightDomainPasses` and scheduler dispatch.

- See [stage-02-conditions.md](stage-02-conditions.md), [stage-04-scheduling.md](stage-04-scheduling.md),
  [stage-11-hygiene.md](stage-11-hygiene.md).
