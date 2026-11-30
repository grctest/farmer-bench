# Stage 5 — Welfare, housing and disposal

Audit frame: `--seed 1` (recorded, not executed) · `standard` · `herd` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`get_welfare_report`, housing/pasture tools, `manage_predation` actions where applicable; confinement/range effects, heat and stocking pressure, mortality, disposal compounding and recovery tools. No welfare label is assumed to create a premium.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Welfare and predation tools registered once with their action sets. | `src/farmbench/tools/registry/animal-care.ts`; `src/farmbench/tools/registry/predation.ts` | source-verified | Pass |
| Reachable | Housing/pasture state and herd presence gate the tools; capacity checked. | `src/farmbench/engine/housing.ts#checkHousingCapacity`; `src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty` | source-verified | Pass |
| Executed | Welfare band and mortality/disposal effects reach observations and settlement. | `src/farmbench/engine/livestock-welfare.ts#welfareBand`; `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge` | source-verified | Pass |
| Effective | Overstocking penalty and disposal compounding change persisted condition/cost, not just a label. | `housing-grazing.ts#overstockingConditionPenalty`; `livestock-husbandry.ts#disposalCompoundCharge` | source-verified | Pass |
| Observable / recoverable | Welfare report and notices disclose condition and next recovery tool. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Pass |
| Settled / durable | Disposal charges post once; condition state survives ticks. | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Pass |
| Repeatable / economical | Recovery tools re-runnable; premium economics not verifiable. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `get_welfare_report`, housing/pasture tools, `manage_predation` (`register`/`install`/`dispose`/`hygiene`/`risk`/`status`).
- **Registration / availability predicate:** livestock/structures domains; capacity and herd prerequisites.
- **Handler:** welfare and predation handlers project/mutate persisted state.
- **Engine mutation:** condition, mortality and disposal charges recorded.
- **Scheduler / Night caller:** overstocking and mortality effects applied in Night livestock pass.
- **Persisted state / invariants:** condition bounded by invariants after mutation.
- **Observation / alert:** welfare report with enabling tools for recovery.
- **Ledger / NAV / settlement:** disposal compounding posts once; herd NAV reflects condition.

## Positive path

Maintain stocking within housing capacity; welfare report shows a healthy band with no disposal compounding.

## Negative / guard path

Overstock or a death triggers a condition penalty and a disposal charge; recovery tools are named in the observation.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`. Historical stage analysis above is retained; no runtime probe was run.
