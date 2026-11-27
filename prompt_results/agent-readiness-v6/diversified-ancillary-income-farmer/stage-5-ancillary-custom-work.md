# Stage 5 — Ancillary/custom work

Stage verdict: **Fully functional by source**.

## Scope

`post_custom_offer`, `record_ancillary_income`; rate/units, off-farm wage path, owner availability, phase/season caps, dominance guard, late liability.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `post_custom_offer`, `record_ancillary_income`; rate/units, off-farm wage path, owner availability, phase/season caps, dominance guard, late liability. | source-verified |
| Reachable | Diversification tools plus finance payables; rates are catalog/state-derived and caller rates ignored. | source-verified |
| Executed | Offers are matched to posted records; caps are phase-specific via `phaseAncillaryCapCents`. | source-verified |
| Effective | `ancillaryIncomeCents`, `customWorkMarginCents`, `customWorkLateLiabilityCents` and `ancillaryDominanceGuard` are computed from posted state, not caller claims. | source-verified |
| Observable/recoverable | Late liability and exhausted caps return specific codes. | source-verified |
| Settled/durable | Capped jobs post real cash once; late work adds a payable, not duplicate income. | source-verified |
| Repeatable/economical | Post an offer and record work within the phase cap; assert cash equals the catalog rate times units. / Exceed the cap or exceed dominance; assert a specific rejection and no cash beyond the cap. | source-verified |

## Complete trace

- **Public tool / action and schema:** `post_custom_offer`, `record_ancillary_income`; rate/units, off-farm wage path, owner availability, phase/season caps, dominance guard, late liability.
- **Registration and availability predicate:** Diversification tools plus finance payables; rates are catalog/state-derived and caller rates ignored.
- **Handler:** Offers are matched to posted records; caps are phase-specific via `phaseAncillaryCapCents`.
- **Engine mutation:** `ancillaryIncomeCents`, `customWorkMarginCents`, `customWorkLateLiabilityCents` and `ancillaryDominanceGuard` are computed from posted state, not caller claims.
- **Scheduler / Night caller:** No Night dependency; ancillary work posts cash synchronously.
- **Persisted state and invariants:** Caps and dominance guard are bounded and invariant-checked.
- **Observation / alert:** Late liability and exhausted caps return specific codes.
- **Ledger / NAV / settlement:** Capped jobs post real cash once; late work adds a payable, not duplicate income.

Exact source symbols: src/farmbench/engine/ancillary-income.ts#ancillaryIncomeCents; src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents; src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard; src/farmbench/engine/ancillary-income.ts#customWorkLateLiabilityCents; src/farmbench/tools/registry/finance.ts#financeToolEntries.

## Positive path

Post an offer and record work within the phase cap; assert cash equals the catalog rate times units.

## Negative / guard path

Exceed the cap or exceed dominance; assert a specific rejection and no cash beyond the cap.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
