# Stage 5 — Welfare, housing and disposal

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`get_welfare_report`, housing/pasture tools, `manage_predation` where applicable; confinement/range effects, heat and stocking pressure, mortality, disposal compounding and recovery.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_welfare_report`, `manage_predation`, housing tools registered once. | source-verified |
| Reachable | Domain and herd prerequisites; herd-size/structure gates. | source-verified |
| Executed | `welfareBand`, `checkHousingCapacity`, `overstockingConditionPenalty` feed live state. | source-verified |
| Effective | Heat/stocking pressure changes condition and mortality; disposal compounding charges persist. | source-verified |
| Observable/recoverable | Welfare band and disposal duties observable with enabling tools. | source-verified |
| Settled/durable | Disposal charges post once; mortality changes herd value in NAV. | source-verified |
| Repeatable/economical | No welfare label creates an unearned premium; recovery tools gate on state. | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_welfare_report`, housing/pasture tools, `manage_predation register/install/dispose/hygiene/risk/status`.
- **Registration and availability predicate:** Hazard/domain prerequisites; housing requires a structure.
- **Handler:** `managePredation` and housing handlers mutate live records.
- **Engine mutation:** `welfareBand`, `checkHousingCapacity`, `overstockingConditionPenalty`, `disposalCompoundCharge`, `arrivalStandstill` reach live herd condition.
- **Scheduler / Night caller:** Predation/health Night passes apply mortality and notices.
- **Persisted state and invariants:** `assertPredationState`/`assertLivestock` bound records.
- **Observation / alert:** Welfare band, crowding and disposal notices with enabling tools.
- **Ledger / NAV / settlement:** Disposal and control charges post once; mortality in NAV.

Exact source symbols: src/farmbench/engine/livestock-welfare.ts#welfareBand; src/farmbench/engine/housing.ts#checkHousingCapacity; src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty; src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge / #arrivalStandstill.

## Positive path

Maintain confinement capacity and timely disposal; assert welfare band and no compounding charge.

## Negative / guard path

Overstock or leave a carcass undisposed; assert condition penalty and a compounding charge with no unearned premium.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
