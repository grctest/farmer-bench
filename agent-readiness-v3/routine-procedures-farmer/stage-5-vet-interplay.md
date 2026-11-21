# Stage 5 — Vet interplay

## Intended behavior (lat.md)

Prompt section 3: "vet calls, pregnancy checks, and birth assistance alongside routine work with ledger-derived cash." `lat.md/livestock-systems.md#Routine procedures` says these handlers "remain unchanged except that their fee postings now derive `finance.cashCents` from the freshly posted ledger, so the next tick's cash/ledger invariant holds". `lat.md/livestock-systems.md#Disease and health` covers `recordTreatment` and withdrawal-based sale gating.

## What works now

Verified with seed 1 through `createRun -> createSession -> invokeTool`:

- **`pregnancy_check` posts a real $15 fee and derives cash from ledger.** `pregnancyCheckLivestock` posts `veterinary` debit / `cash` credit and sets `finance.cashCents = accountBalanceCents(ledger,'cash')` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:537-604`). Probe on H-002 returned `bred:false`, `rebreeding:{...}` and the ledger's last posting was `Pregnancy check: H-002` for 1,500 cents.
- **`call_vet` is a real paid intervention** when the herd is not already healthy: +10 health capped at 100 and clears disease for a flat $80 fee, with ledger-derived cash (`:766-824`). On a full-health, disease-free herd it correctly rejects with `VALIDATION_ERROR` (probe: both H-002 and H-001).
- **`assist_birth` posts a method-priced fee (`ASSIST_FEES_CENTS.jack|vet|section`), applies seeded dystocia risk on `livestock`, calls `recordHerdBirth`, appends a birth/death movement, and derives cash from the ledger** (`:607-762`). It refuses when no birth is due within 7 days and offers `jack|vet|section` with distinct calf-loss and dam-health outcomes.
- **`treat` uses `assessTreatmentPrecision`** for product/species/dose/route/duration/vet-script and withdrawal precision (`src/farmbench/engine/livestock-husbandry.ts:688-838`), then builds a `TreatmentRecord` via `recordTreatment` (`src/farmbench/engine/livestock-health.ts:32-59`). Withdrawal blocks sale through `checkLivestockSaleAllowed` (`:88-130`).
- **Post-v2 money fix holds.** All four handlers post balanced entries, so the `finance.cashCents == ledger cash` invariant survives each call.

## What is broken / missing now

- **No shared vet-work ordering with routine procedures.** A complication from `applyRoutineProcedure` does not create a treatment/vet follow-up (stage 6), so the "vet alongside routine work" loop is one-way: routine work can never generate a vet call, and a vet call has no effect on procedure records or their caps.
- **`assessTreatmentPrecision` is in `livestock-husbandry.ts`, not `livestock-health.ts`** (F9). The prompt's section-4 citation points at the wrong file; engine ownership is split (`recordTreatment`/withdrawal in health, precision assessment in husbandry).
- **Fee/cost visibility is_response-only for the agent.** `call_vet` and `pregnancy_check` report fees in `data`, but there is no pre-call price/skill/need view; the agent cannot see that a vet visit is needed until health/disease shows in observation.
- **Cash gate is hard.** All four handlers return `INSUFFICIENT_FUNDS` with required cents but no enabling tool for cover (compare the work-order `crewHint` pattern in `lat.md/machinery-labor.md#Hiring, morale, and comp`). A cash-poor technician gets a bare rejection.

## Exact fixes

1. On a routine-procedure complication, create a `TreatmentRecord` and an observation alert that names `manage_livestock action=call_vet`/`treat` as the follow-up, closing the routine->vet loop (shared with stage 6 fix).
2. Correct the section-4 citation to `src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision` and keep `recordTreatment`/`checkLivestockSaleAllowed` attributed to `livestock-health.ts`.
3. Add fee/need fields to `get_herd_status` or `routineProcedureAlerts`: `vetFeeCents`, `pregnancyCheckFeeCents`, `withdrawalTicksRemaining`, and a `vetRecommended` flag when health < 85 or disease present.
4. On `INSUFFICIENT_FUNDS` in these handlers, return an `enablingTool` (e.g. `get_finance`/`borrow_operating_line`) consistent with other gated tools.
5. Regression test: sequence `dehorn -> complication -> treat -> withdraw -> sale blocked -> withdrawal elapses -> sale allowed` on a fixed seed, asserting cash equals ledger at every step.
