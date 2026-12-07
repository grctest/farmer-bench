# Stage 3: Pivot A - add an enterprise

Add one enterprise and confirm its domain activates and simulates next tick.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `manage_bees action=establish`, `manage_poultry`, `buy_livestock`. |
| Schema | action/species discriminators. |
| Registration/availability | `tools/livestock/apiary.ts#apiaryToolEntries`; livestock registries. |
| Handler | establishes colonies / adds herd. |
| Engine mutation | new state arrays. |
| Scheduler/Night caller | bees/livestock systems run in fixed canonical slots. |
| Persisted state/invariants | `activeDomains` derives apiary/bees/livestock from presence (`src/farmbench/engine/active-domains.ts:11-35`). |
| Observation/alert | domain capability map. |
| Ledger/NAV | purchase cost; new assets. |
| Source symbol | `src/farmbench/engine/active-domains.ts#activeDomains` (11). |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: enterprise tools are registered.
2. Registration: single.
3. Availability: phase/domain gates.
4. Handler: mutates state.
5. Engine mutation: adds enterprise state.
6. Night: `CANONICAL_SYSTEM_ORDER` (`tick.ts:33`) stays fixed; the domain advances inside its slot.
7. Invariants: `assertDomainCapabilities` (`active-domains.ts:110`).
8. Observation: capability map shows enabled/present.
9. Ledger: one debit.
10. Evidence: source-verified.

## Verdict

Fully functional in source for the additive pivot. Not all enterprise tools are un-gated; each carries its own prerequisite. Runtime not re-probed.
