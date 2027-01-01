# Stage 5 — Vet interplay

> **Pre-remediation audit snapshot (2026-12-29).** Current status: all open findings are implemented and verified — see [findings-and-fixes.md](findings-and-fixes.md#implementation-status). The evidence below is preserved as the original audit.

Question: do `call_vet`, `pregnancy_check`, `assist_birth` and `treat` share
ledger cash and withdrawal truth with routine procedures?

## Evidence matrix

| Path | Ledger | Shared withdrawal | Evidence class |
|---|---|---|---|
| Routine complication | `veterinary` debit / `cash` credit, twice (cost + 50 %) | `recordTreatment` appended to `herd.treatments` | `source-verified` |
| `treat` | `veterinary`/`cash` (via treatment path) | writes `herd.treatments`; `checkLivestockSaleAllowed` reads them | `source-verified` |
| `pregnancy_check` | `veterinary` debit / `cash` credit (1,500 c) | records a `preg_check` health task | `source-verified` |
| `assist_birth` | `veterinary` debit / `cash` credit (3,000 / 12,000 / 35,000 c) | health penalty; no treatment row | `source-verified` |
| `call_vet` | `veterinary` debit / `cash` credit (`8,000 * standing`) | clears disease, +10 health, reputation +1 | `source-verified` |

## Trace

- Shared cash authority: every one of these handlers posts through
  `postLedgerEntry` (`src/farmbench/engine/ledger.ts#postLedgerEntry`) and then
  sets `finance.cashCents` from `accountBalanceCents(ledger, 'cash')`. The cash
  gate reads `state.finance.cashCents`; there is no caller-supplied fee.
- `call_vet`
  - Handler `callVetLivestock` in `src/farmbench/engine/livestock/call-vet.ts`.
  - Requires a persisted `vet_visit` script (`vetScriptFor`), else
    `VET_SCRIPT_REQUIRED` with `enablingTool: 'issue_vet_script'`; the script is
    issued by the registered `issue_vet_script` tool in
    `src/farmbench/tools/registry/animal-care.ts` (order 1580+).
  - Refuses a reportable pathogen with `REPORTABLE_DISEASE_HOLD` and names
    `report_disease`; refuses an already-full healthy herd.
  - Fee = `8,000 * reputationServiceFeeMultiplier(vet standing)`; posts
    `veterinary`/`cash`, clears disease, adds +10 health, bumps vet reputation.
  - Evidence: `source-verified`.
- `pregnancy_check`
  - Handler `pregnancyCheckLivestock`
    (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts`, line 693).
  - Flat `FEE_CENTS = 1500`; records a `preg_check` health-task outcome and
    posts `veterinary`/`cash`; returns `bred`, `daysBred`, `pregCheckRecordId`
    and gestation info.
  - Evidence: `source-verified`.
- `assist_birth`
  - Handler `assistBirthLivestock` (line 784). Requires
    `breeding.status === 'bred'` and `daysBred >= gestationDays - 7`, else
    `VALIDATION_ERROR`.
  - Method `jack` (3,000 c) / `vet` (12,000 c) / `section` (35,000 c); operator
    skill from `routineOperatorSkill` (state, not caller); `jack` on a
    non-routine dystocia draws on the `livestock` stream and can lose the calf;
    `section` saves the calf with a 5-point dam health penalty.
  - Posts `veterinary`/`cash`, sets `daysSinceBirth = 0`, adds head when the
    calf survives.
  - Evidence: `source-verified`.
- `treat`
  - Handler `treatLivestock` (line 1003). Resolves the vet script from state
    (`vetScriptFor`), rejects forbidden/under/over dose through
    `assessTreatmentPrecision` (`src/farmbench/engine/livestock-husbandry.ts`),
    enforces label withdrawal (`WITHDRAWAL_TOO_SHORT`), scopes by
    cohort/animal, and appends a `recordTreatment` row.
  - Evidence: `source-verified`.
- Shared withdrawal
  - `checkLivestockSaleAllowed`
    (`src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`)
    takes `herd.treatments`; `withdrawalTicksRemaining` is
    `max(0, startedTick + withdrawalTicks - currentTick)`. The routine
    complication's `recordTreatment(..., 56, ...)` row is read by the same
    sale gate, `get_herd_status` (`withdrawal.treatments`), and
    `livestockSaleGate`. So a routine complication and a vet treatment share
    one withdrawal clock; a treated herd cannot sell until it lapses.
  - Evidence: `source-verified`.

## Outcome

**Shared truth confirmed.** Routine complications and the vet/birth/treat
actions use the same ledger-derived cash and the same persisted
`herd.treatments` withdrawal clock. The only weakness is that a complication's
specific follow-up deadline (`followUpDueDay`) is not part of this shared read
(RP-02).

