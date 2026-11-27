# Stage 7 — Profit (worker-safety and PPE farmer)

**Stage verdict: Not verifiable.** Protection mechanics are source-verified as live. Injury-prevention economics are not: no runtime probe and no safety/PPE counterfactual lane exist.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Question | Evidence source | Evidence class | Result |
|---|---|---|---|
| Does certification/PPE change injury rolls? | `rollInjury` `labor-system.ts:190-220`, `ppeHazardFactor` `labour-compliance.ts:168` | source-verified | Yes |
| Does exposure reach owner capability? | `ownerExposureHazard` `owner-exposure.ts:111`, caller `labor-system.ts:421` | source-verified | Yes |
| Do injuries settle cash/NAV? | workers-comp `labour-management.ts:792,804`, sick pay ledger at `labor-system.ts:480+` | source-verified | Yes |
| Is there a safety counterfactual? | `V6_PERSONA_LENSES` (`lifecycle-drivers-environmental.ts:1589`) has no safety lane; `profit-opportunities.ts` has no safety entry | source-verified | No |
| Is seed 1 profitable? | committed reference checker | committed-artifact / historical | Seed 1 unprofitable generically; not safety-specific |

## Complete trace

`scoreFarmRun` (`src/farmbench/engine/scoring.ts:968`) books the economic residue of injuries through cash (sick pay, claims, premiums) and labour capacity, but no published lane compares a protected crew with an unprotected crew, and no opportunity points the agent toward protection levers. Without a fixed-seed careful-vs-control run, the net labour saved versus PPE/certification spend cannot be asserted.

## Findings raised in this stage

- **WSP-5 (High, design):** missing safety/PPE counterfactual; see [findings-and-fixes.md](findings-and-fixes.md).
- **WSP-7 (Low):** missing safety opportunity lever.
