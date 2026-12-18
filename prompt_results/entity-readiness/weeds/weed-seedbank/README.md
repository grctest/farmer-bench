# weed seedbank — FarmBench individual-entity readiness audit

Entity: **weed seedbank** (0–1 soil state that grows, is controlled and is
suppressed by cover). Prompt: `prompts/plan-prompt/weed-01-weed-seedbank.md`.
This is a **source-verified re-audit of the current codebase**; the previous
files in this folder were treated as historical leads only.

## Persona / evidence record

- Fixed seed: `1` (declared for evidence framing only).
- Ruleset: `realism_v1`.
- Opening scenario: `standard` (canonical opening).
- Horizon: 365 days (one crop year; carryover examined across a second season).
- Runtime behavior: **not re-probed**. No fixed-seed dispatcher probe, no live
  provider/LLM, no tests/check chain. A read-only schema-inspection command was
  used only to confirm exported tool-schema keys; it is classified
  **source-verified**, not runtime-probed.
- Evidence classes used below: **source-verified**, **committed-artifact**,
  **historical**. No material claim is labelled runtime-probed.

## Verdict

- **Overall: Partially functional.**
- **Technical support: established (source-verified).** The live Night writer
  `agronomy.ts#createAgronomySystem` calls `soil.ts#advanceWeedSeedbank` on every
  field/tick (growth `(escaped ? 0.06 : 0.01)×days`, cover `−0.05×days`, clamp
  0..1) and persists `field.weedSeedbank`; control settlement flows through
  `application-constraints.ts#mechanicalSeedbankAfter` on weed work-order
  completion. `projectWeedSeedbank` is an advisory-only projection reader and
  stays out of settlement by design (authority-map `advisory-with-caller`).
- **Economic viability: not established.** No runtime 365-day run was performed;
  the only fixed-seed weed lane in source (`v6-weed-seedbank-care-farmer`) prices
  a proxy lot and is not in the committed 120-lens reference artifact.

## Stage index (section 3)

One document per stage; all include the evidence matrix and the complete trace.

| # | Stage | Result | Document |
|---|---|---|---|
| 1 | Identity and state | fully functional | [stage-01-identity-and-state.md](stage-01-identity-and-state.md) |
| 2 | Dynamics and live callers | fully functional (drift caveat WS-02) | [stage-02-dynamics-and-live-callers.md](stage-02-dynamics-and-live-callers.md) |
| 3 | Advisory separation | fully functional (by design) | [stage-03-advisory-separation.md](stage-03-advisory-separation.md) |
| 4 | Control decision and economics | fully functional | [stage-04-control-decision-and-economics.md](stage-04-control-decision-and-economics.md) |
| 5 | Cross-season persistence | fully functional | [stage-05-cross-season-persistence.md](stage-05-cross-season-persistence.md) |
| 6 | Observation and alerts | fully functional | [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md) |
| 7 | Failure modes and recovery | partially functional (WS-01) | [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md) |
| 8 | Profit, invariants and repeatability | not verifiable (source-only) | [stage-08-profit-invariants-and-repeatability.md](stage-08-profit-invariants-and-repeatability.md) |

[stages.md](stages.md) is a compact index of the same traces.
[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 1 | WS-01 |
| Low | 2 | WS-02, WS-03 |

Top findings: **WS-01** (no affordability gate on weed work orders — the
"insufficient cash" failure mode is not a specific rejection), **WS-02** (the
`controlled: true` / `−0.18` branch of `advanceWeedSeedbank` has no live
production caller), **WS-03** (weed economics only via a proxy lens; no runtime
establishment).

## Entity anchors (source-verified)

- `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `#projectWeedSeedbank`,
  `#decayHerbicideCarryover`; bounded 0..1 by
  `src/farmbench/engine/state/invariants.ts#assertFieldChemicalState`.
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` (Night writer),
  `#weedCompletionCharges`, `#weedChargeOrderTag`, `#fieldMoaResistance`.
- `src/farmbench/engine/application-constraints.ts#weedStageFromSeedbank`,
  `#weedToolDecision`, `#WEED_TOOL_ECONOMICS`, `#weedPassChargeCents`,
  `#mechanicalSeedbankAfter`, `#resistanceFactorAfterSpray`.
- `src/farmbench/tools/registry/observability.ts#weedRiskView` (advisory read),
  `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts`.
