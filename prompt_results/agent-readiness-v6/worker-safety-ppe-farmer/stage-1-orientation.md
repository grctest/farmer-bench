# Stage 1 - Orientation (safety, labour compliance, wellbeing, bin safety)

Verdict: **Partially functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_safety_status` (`src/farmbench/tools/registry/observe.ts:1446`), `get_labour_compliance_status`, `get_wellbeing_status`, `get_bin_safety_status` are each registered once in `observeToolEntries`. |
| Reachable | pass | Read-only, phase `*`. |
| Executed | pass | Each handler reads persisted state (`state.safety`, `ppeStatus`, `ownerStatusPayload`, bin safety). |
| Effective | **partial** | `get_safety_status` returns hazards, PPE stock/factor, heat factor, strain exposure, required certifications, worker certification lists and recent notices - but no worker injury records and no workers-comp claims (WS-04). |
| Observable / recoverable | pass | `enablingTool: 'buy_ppe'` is named; recent `SAFETY_INCIDENT`/`REGULATORY_BLOCK` notices are included. |
| Settled / durable | n/a | Read-only. |
| Repeatable / economical | pass | Deterministic reads. |

## Trace

- Tools: `get_safety_status`, `get_labour_compliance_status`, `get_wellbeing_status`, `get_bin_safety_status`.
- Registration: `observeToolEntries`.
- Handler: `invoke` in observe.ts.
- Engine reads: `src/farmbench/engine/safety-system.ts#heatInjuryFactor`, `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor`, `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload`.
- Night caller: n/a.
- Persisted state: `state.safety`, `state.labour`, `state.extendedSystems.wellbeing`.
- Observation/alert: notices filtered to four safety codes, last five.
- Ledger/NAV: none.
- Exact symbols: `get_safety_status`, `heatInjuryFactor`, `ppeHazardFactor`, `ownerStatusPayload`.

## Notes

WS-04 in findings-and-fixes.md: a safety manager cannot see which worker is injured or what a claim would pay.
