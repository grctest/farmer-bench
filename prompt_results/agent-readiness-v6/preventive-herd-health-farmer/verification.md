# Verification — preventive herd-health farmer

## What was run

No application execution: no `bun test`, no check chain, no CLI command, no dispatcher probe, no live provider. **Runtime behavior is not re-probed.** Findings are **source-verified**; generic reference statements are **committed-artifact**/**historical**.

## Source-verified checks

| Check | Result | Citation |
|---|---|---|
| Registry uniqueness / visibility / schemas | Pass | `src/farmbench/tools/registry.ts:578,635,714,736,802` |
| Dispatcher validation, alias normalization, idempotency | Pass | `dispatcher.ts:832,1416-1438`; `tool-validation.ts:39`; `registry-types.ts:325` |
| Livestock-only tool availability | Pass | `registry.ts#availableToolsForState:701-732` |
| Due-gated diagnostics | Pass (PHH-6 closed) | `herd-health-programme.ts#runHealthDiagnostic:234-247` |
| State-derived operator skill | Pass (PHH-4 closed) | `tools/registry/herd-health.ts:87-93` |
| Vaccination minimum interval / expiry / efficacy | Pass | `livestock-disease.ts#vaccinateHerd:237`; `vaccine-efficacy.ts:6` |
| Cold-chain Night caller | Pass (private owner) | `herd-work.ts:438`; `labor-system.ts:678,700,1256` |
| Coverage consumes risk factor; sale gate reads disease truth | Pass | `livestock-disease.ts:201`; `livestock-sale-gate.ts:274` |
| Synthetic fridge seam | Fail (PHH-8) | `herd-work.ts:86` |
| Care stamp from programme | Fail (PHH-11) | `herd-health-programme.ts:200` |
| Health counterfactual | Fail (PHH-12) | `lifecycle-drivers-environmental.ts:1589` |

## Symbol status

All section-4 named symbols resolve in current source except `runNightDomainPasses`, which is present but **private** (`src/farmbench/engine/labor-system.ts:678`) and therefore cannot be imported as a public symbol. No absent symbol recorded; the citation is recorded as a visibility nuance rather than a defect.

## Limitations

- Source-only analysis can establish unwired seams; it cannot establish that a full programme season prevents disease profitably.
- Filesystem reads intermittently returned `Input/output error`; every cited line was re-read until clean. No claim rests on a failed read.
