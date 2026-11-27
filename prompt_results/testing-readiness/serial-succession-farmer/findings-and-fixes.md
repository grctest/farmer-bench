# Findings and fixes — serial-succession farmer

Severity-ranked, source-verified defects for the succession-as-tool lens. "High" = a caller can take a benefit without the published cost; "Medium" = bounded but brittle or misattributed behavior; "Low" = documentation/evidence note. All proposed fixes are prose only — **no source, test, config, golden or `lat.md/` file was modified; no live provider was invoked; no runtime probe was run** (filesystem `EIO` in the audit window).

---

## Critical

None. The ownership-transfer seam is a documenting stub (`succession.ts:114-116`) and death grants no inheritance.

---

## High

### SS-1 — Zero-cost succession still earns +5 lender standing (free standing mint)
- **Evidence:** `src/farmbench/engine/succession.ts:59-78` skips the ledger posting entirely when `estateCostCents === 0`, but `:110` calls `adjustReputation(next, 'lender', 5, ...)` unconditionally. `src/farmbench/tools/registry/operations.ts:713-725` accepts `estateCostCents: 0` (only negative/non-integer/cash-exceeding values are rejected) and `:728-736` reports success. The published `DEFAULT_ESTATE_COST_CENTS = 250_000` (`succession.ts:29`) is used only by the auto-file path (`:135,142`); the tool duplicates a `250_000` literal at `operations.ts:714` rather than importing the constant.
- **Where:** `src/farmbench/engine/succession.ts:29,50-78,110`; `src/farmbench/tools/registry/operations.ts:713-736`.
- **Proposed fix:** require `estateCostCents >= DEFAULT_ESTATE_COST_CENTS` (or a server-derived floor from the catalog) at both seams; echo a caller override as `ignoredArgs` instead of using it; grant the standing only after a successful balanced posting. Add a regression asserting that a zero-cost call returns a domain rejection with no reputation delta.

---

## Medium

### SS-2 — Auto-file uses exact `waitingDays === 30`, so a skipped counter never triggers
- **Evidence:** `succession.ts:134` requires equality with `SUCCESSION_AUTO_TRIGGER_NIGHTS`; `labor-system.ts:494-496` increments by one only when the previous night was also unavailable. A restored/paused state with `waitingDays > 30` never satisfies the gate.
- **Where:** `src/farmbench/engine/succession.ts:130-138`; `src/farmbench/engine/labor-system.ts:485-496`.
- **Proposed fix:** use `waitingDays >= SUCCESSION_AUTO_TRIGGER_NIGHTS` and persist an `autoFiled` marker so the once-only property does not depend on exact equality. `needs runtime confirmation` whether any shipped path can skip the exact value.

### SS-3 — Death freezes ticks but has no named `FarmOutcome`
- **Evidence:** `facade.ts:310-315` short-circuits `endPhase` on `isRunOverByOwnerDeath`; `owner-lifecycle.ts:135-152` writes only lifecycle stamps; `scoring.ts:119-124` `FarmOutcome` has five variants and no owner-death entry. The notice text says the run ends (`operations.ts:821-823`).
- **Where:** `src/farmbench/engine/facade.ts:310-315`; `src/farmbench/engine/scoring.ts:119-124`; `src/farmbench/tools/registry/operations.ts:800-833`.
- **Proposed fix:** add an `owner_death` terminal outcome (or a `terminationReason` on the score card) so a sealed result can attribute the freeze without reading notices; keep rankability exclusion consistent with `RANKABLE_OUTCOMES` (`rankability.ts:9`).

---

## Low

### SS-4 — Auto-file call site is in the automation Night pass, not the finance lifecycle docs point at
- **Evidence:** `finance-system.ts` has no succession call; `automation.ts:31,382` calls `advanceSuccessionNight` inside `runNightAutomations`. [[lat.md/finance-night.md#Lifecycle and household]] describes `financialLifecyclesNight` as the lifecycle wrapper and does not name the succession call.
- **Proposed fix:** add a cross-reference in [[lat.md/community-welfare.md#Succession]] and [[lat.md/finance-night.md#Lifecycle and household]] naming `runNightAutomations` as the live call site so the doc matches the code.

---

## What held (regression-safe behavior)

- A second plan is refused by both the engine (`RangeError`, `succession.ts:47-49`) and the auto-file no-op (`:124-129`); one-shot standing is not repeatable.
- Insufficient cash is rejected at the tool (`INSUFFICIENT_CASH`, `operations.ts:723`) and engine (`RangeError`, `succession.ts:57`).
- The auto-file uses the published `DEFAULT_ESTATE_COST_CENTS = 250,000`, names `family-successor`, and can run only once (`succession.ts:134-143`).
- Death transfers no land or cash (`owner-lifecycle.ts:135-152`; `succession.ts:114-116`) and stops ticking (`facade.ts:310-315`).
- `ownerLaborFactor` affects only labour share/coverage (`owner-lifecycle.ts:155-169`); the ledger remains balanced (`ledger.ts:223`).
- No source, fixture, golden or documentation file was changed; no provider was called; no runtime result is claimed.
