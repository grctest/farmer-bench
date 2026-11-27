# Stage 7 — Outcome and repeatability

Stage verdict: **Not verifiable**.

## Scope

Plan variance, mixed-domain invariants, cash/NAV and a second pivot through day 365.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Plan variance, mixed-domain invariants, cash/NAV and a second pivot through day 365. | source-verified |
| Reachable | Reads: `scoreFarmRun`, `assessNavAcrossStates`, `assertStateInvariants`, `assertFarmPlanState`, `assertLandEnterpriseState`. | source-verified |
| Executed | No dedicated verdict tool; scoring computes mixed-domain NAV on one basis. | source-verified |
| Effective | `resolveRunConfig` fixes ruleset/livestock detail; score includes all active domain assets/liabilities. | source-verified |
| Observable/recoverable | Variance and NAV breakdown are observable. | source-verified |
| Settled/durable | Cash/NAV post once per event (source-verified); no fixed-seed profitable-after-switch result was measured. | source-verified |
| Repeatable/economical | Run two pivots and assert every domain's assets/liabilities appear once in terminal NAV. / Pivot into an unsupported enterprise id; assert a validation rejection with unchanged plan and NAV. | source-verified |

## Complete trace

- **Public tool / action and schema:** Plan variance, mixed-domain invariants, cash/NAV and a second pivot through day 365.
- **Registration and availability predicate:** Reads: `scoreFarmRun`, `assessNavAcrossStates`, `assertStateInvariants`, `assertFarmPlanState`, `assertLandEnterpriseState`.
- **Handler:** No dedicated verdict tool; scoring computes mixed-domain NAV on one basis.
- **Engine mutation:** `resolveRunConfig` fixes ruleset/livestock detail; score includes all active domain assets/liabilities.
- **Scheduler / Night caller:** Invariants run on every tick and at commit; pivots do not change the system set.
- **Persisted state and invariants:** Mixed-domain state remains valid across the year boundary (source-verified).
- **Observation / alert:** Variance and NAV breakdown are observable.
- **Ledger / NAV / settlement:** Cash/NAV post once per event (source-verified); no fixed-seed profitable-after-switch result was measured.

Exact source symbols: src/farmbench/engine/run-config.ts#resolveRunConfig; src/farmbench/engine/scoring.ts#scoreFarmRun; src/farmbench/engine/state/nav.ts#assessNavAcrossStates; src/farmbench/engine/state/invariants-extra.ts#assertFarmPlanState; src/farmbench/engine/state/invariants-extra.ts#assertLandEnterpriseState.

## Positive path

Run two pivots and assert every domain's assets/liabilities appear once in terminal NAV.

## Negative / guard path

Pivot into an unsupported enterprise id; assert a validation rejection with unchanged plan and NAV.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
