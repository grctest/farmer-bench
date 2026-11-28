# Stage 6 — Predation/pasture

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`manage_predation register/install/risk/hygiene/dispose/status`, `manage_pasture`, `checkRotation`/`grazePaddock`, stocking density, `manage_forage budget/status`.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `manage_predation` (all actions), `manage_pasture`, `manage_forage`, registered once. | source-verified |
| Reachable | `manage_predation` (predation.ts:27), `manage_pasture`/`manage_forage` (registry-work-order-forage.ts). | source-verified |
| Executed | Installable control IDs published in tool description; guardian_dog assignment requires a compatible herd. | source-verified |
| Effective | `advancePredationNight` applies control efficacy/permits and disposal duties to live herd mortality and notices. | source-verified |
| Observable/recoverable | Predation risk, control status and disposal duties observable with named enabling tools. | source-verified |
| Settled/durable | Control cost and dead-stock disposal charges post once; mortality changes herd value in NAV. | source-verified |
| Repeatable/economical | Valid permit + guardian dog → reduced risk and live mortality effect; expired permit or skipped disposal → specific rejection/charge with no benefit. | source-verified |

## Complete trace

- **Public tool / action and schema:** `manage_predation register/install/risk/hygiene/dispose/status`, `manage_pasture`, `checkRotation`/`grazePaddock`, stocking density, `manage_forage budget/status`.
- **Registration and availability predicate:** `manage_predation` (predation.ts:27), `manage_pasture`/`manage_forage` (registry-work-order-forage.ts).
- **Handler:** Registered once; installable control IDs published in tool description; guardian_dog assignment requires a compatible herd.
- **Engine mutation:** `advancePredationNight` applies control efficacy/permits and disposal duties to live herd mortality and notices.
- **Scheduler / Night caller:** Night pass runs in the composer; paddock rest/residual and forage cover are Night/state-derived.
- **Persisted state and invariants:** Grazing and stocking helpers (`checkRotation`, `grazePaddock`, `stockingDensityAuHa`, `overstockingMortalityUplift`, `checkHousingCapacity`) feed live herd condition; `assertPredationState` bounds control records.
- **Observation / alert:** Predation risk, control status and disposal duties observable with named enabling tools.
- **Ledger / NAV / settlement:** Control cost and dead-stock disposal charges post once; mortality changes herd value in NAV.

Exact source symbols: src/farmbench/engine/predation.ts#advancePredationNight; src/farmbench/engine/grazing.ts#checkRotation; src/farmbench/engine/grazing.ts#grazePaddock; src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa; src/farmbench/engine/housing.ts#checkHousingCapacity; src/farmbench/engine/state/invariants-livestock.ts#assertPredationState.

## Positive path

Install an electric fence with a valid permit and a guardian-dog herd; assert reduced predation risk and a live mortality effect.

## Negative / guard path

Install a control with an expired permit or skip dead-stock disposal; assert a specific rejection/charge and unchanged benefit.

## Findings raised in this stage

None. See `findings-and-fixes.md` for the ranked findings and proposed regressions.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624` and `b22a8a34`). No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: `--seed 1` (recorded, not executed); ruleset `standard`; livestock detail `herd`; default/base opening; horizon 365 days (1460 ticks).
