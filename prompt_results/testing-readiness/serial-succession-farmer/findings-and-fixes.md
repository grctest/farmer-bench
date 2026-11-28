# Findings and fixes — serial-succession farmer (re-run 2026-11-28)

Ranked by severity. Evidence: `S` source-verified, `R` runtime-probed, `A` committed-artifact. No source, test, config, golden, prompt or `lat.md/` file changed; no live provider invoked.

## Open findings

### F-1 — MEDIUM — auto-file uses exact `waitingDays === 30` (`S`)

`advanceSuccessionNight` requires `injury.waitingDays !== SUCCESSION_AUTO_TRIGGER_NIGHTS` to be false (`engine/succession.ts:131`). `labor-system.ts:495` normally increments by one per unavailable night, but a restored, paused or externally seeded state with `waitingDays > 30` never satisfies equality, so the documented auto-file window silently never fires.
**Fix:** use `waitingDays >= SUCCESSION_AUTO_TRIGGER_NIGHTS` and persist an `autoFiled` marker so once-only does not depend on an exact counter; add a regression seeding `waitingDays = 31`.

### F-2 — MEDIUM — owner death freezes ticks but has no named `FarmOutcome` (`S`)

`facade.ts:312` short-circuits `endPhase` on death and `owner-lifecycle.ts:135-152` writes lifecycle stamps only, but `scoring.ts:119-124` `FarmOutcome` has no owner-death variant; `RANKABLE_OUTCOMES` (`runner/rankability.ts:9`) has no matching exclusion. The terminal reason is recoverable only from notices/owner state.
**Fix:** add an `owner_death` outcome (or a `terminationReason` on the score card) and keep rankability exclusion consistent; regression: score a death-terminated run and assert the named outcome.

### F-3 — LOW — auto-file call site is in automation, not the finance lifecycle docs point at (`S`)

`finance-system.ts` has no succession call; `automation.ts:31,384` calls `advanceSuccessionNight`. `lat.md/finance-night.md#Lifecycle and household` describes `financialLifecyclesNight` without naming succession, though `lat.md/community-welfare.md#Succession` does name the helper.
**Fix:** cross-reference `runNightAutomations` in both docs. Documentation only.

### F-4 — LOW — estate-cost literal duplicated at the tool seam (`S`)

The tool hardcodes `250_000` (`tools/registry/operations.ts:714`) while the engine owns `DEFAULT_ESTATE_COST_CENTS = 250,000` (`succession.ts:29`). A constant change could drift the two seams.
**Fix:** import and use the constant in `operations.ts`; echo a caller override as ignored rather than using it.

## Now-fixed (prior findings resolved in current source)

- **SS-1 (High) zero-cost succession still earned +5 standing — FIXED.** `planSuccession` now rejects `estateCostCents < 1` (`succession.ts:50-55`) and always posts the balanced `professional_fees`/`cash` entry before `adjustReputation` (`:59-75,107`); the tool's `PRECONDITION_FAILED` path leaves state unchanged. Verified `S`.

## Regression-safe behaviour confirmed

- Second plan refused at engine and auto-file; one-shot standing is not repeatable `S`.
- Insufficient cash rejected at both seams `S`.
- Auto-file uses the published 250,000c constant, names `family-successor`, runs at most once `S`,`R`.
- Death transfers no land/cash and stops ticking `S`.
- `ownerLaborFactor` changes capacity only; ledger stays balanced `S`,`R`.
