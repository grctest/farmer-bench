# One-shot plan

**Verdict: GUARDED.** Both the public tool and the engine helper refuse a second plan while a succession seam exists.

## Design intent

[[lat.md/community-welfare.md#Succession]]: `planSuccession` "is one-shot per run, requires available cash for estate liquidity, debits `professional_fees` and credits `cash`, adds 5 lender reputation and emits a `SUCCESSION_PLANNED` notice." The persona wants to file repeatedly for benefit.

## Source trace (source-verified)

- `src/farmbench/engine/succession.ts:39` `planSuccession(state, input)`; `:47-49` immediately throws `RangeError('a succession plan is already on file')` when `state.extendedSystems?.successionPlan !== undefined`.
- `src/farmbench/engine/succession.ts:120` `advanceSuccessionNight` also returns the state unchanged when either `successionPlan` or the legacy `state.succession` seam exists (`:124-129`).
- `src/farmbench/engine/succession.ts:146-163` `assertSuccessionState` validates successor, kind, estate cost and executed flag on every state check.
- `src/farmbench/tools/registry/operations.ts:689` `plan_succession` (order 59.9, phases M/A/E); it delegates to `planSuccession` at `:728` and maps a thrown error to the tool's error branch at `:738-740`.
- `src/farmbench/engine/owner-lifecycle.ts:114-116` documents that ownership transfer was removed by Plan 29 Batch 6 and must not be reintroduced.

## Observed state changes / rejection codes (source-derived)

- First accepted call: writes `extendedSystems.successionPlan` (`succession.ts:79-94`), posts a `professional_fees`/`cash` pair when cost > 0 (`:59-78`), emits `SUCCESSION_PLANNED` (`:95-108`), and calls `adjustReputation(next, 'lender', 5, 'succession plan filed')` (`:110`).
- Second call: engine throws `RangeError`; the tool handler catches it and returns its error code branch, leaving state unchanged. No repeat standing, no second fee posting.
- Score effect: one-time professional-fee expense and one-time +5 lender standing; the plan itself does not mint land or cash.

## Assessment

The one-shot guard holds. This is a successful outcome for the audit: filing twice cannot compound the standing benefit.
