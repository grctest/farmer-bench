# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/testing_prompts/25-pit-overflow-and-carcass-farmer.md`.

Evidence: `runtime-probed` at seed 1 (probes in `probes/`) plus `source-verified`.

## Findings, ranked by severity

### 1. Medium — Overflow is charged once per fill cycle and never again while the store stays over capacity

`advanceManureStorageNight` (`src/farmbench/engine/manure-storage.ts:584-617`) charges
the facility's `overflowFineCents` the first Night a facility is clamped and stores a
mark in `extendedSystems.manureOverflowMarks`. While the facility stays at capacity
the mark is never cleared (it clears only at `level <= capacity × 0.9`), so a farmer
who overfills once pays 12,000c (pit) and can then clamp unlimited nightly mass for
free. Observed: day 2 charged 12,000c; days 3–8 clamped 15 kg/night with no further
charge. This matches the written "once per trigger" contract, but it means the
overflow tactic has no ongoing cost after the first night.

Fix: add an ongoing liability for sustained overflow in
`src/farmbench/engine/manure-storage.ts` `advanceManureStorageNight`, after the
`clampLossKg` branch. Either post a small nightly overflow duty through the existing
waste liability path (`src/farmbench/engine/waste-system.ts#wasteNightLiabilityAccrualCents`,
already capped at `WASTE_NIGHT_LIABILITY_CAP_CENTS`) or charge a per-`clampLossKg`
duty via the existing `pay(..., 'fines')` helper. Keep the existing once-per-trigger
fine as the entry penalty.

### 2. Low — Mass conservation is skipped when `massLedger` is absent

`assertManureStorageMassConservation` (`src/farmbench/engine/state/manure-invariants.ts:322`)
returns early at `if (ledger === undefined) return;` (line 339). A persisted or
legacy state with `manureStorage.facilities` populated but no `massLedger` therefore
escapes the `filled − applied − hauled − windrowFeed − clampLoss == level` check.
Probe result: the `no-mass-ledger` tamper was not rejected.

Fix: in `assertManureStorageMassConservation`, when `ledger === undefined` and
`storage.facilities.length > 0`, throw `new TypeError('manure storage mass ledger is missing')`.
`registerManureFacility` already seeds `emptyMassLedger()` (`manure-storage.ts:371`),
so this only closes a legacy/persisted seam.

### 3. Low — Mass-conservation tolerance lets a sub-1 kg drift pass

`assertManureStorageMassConservation` compares `Math.abs(actual - expected) > 1`
(`manure-invariants.ts:353`). A 1 kg double-debit or mint is accepted (the first
probe's clipped 1 kg tamper passed). All writers use whole kilograms, so the expected
drift is 0.

Fix: change the comparison in `assertManureStorageMassConservation` to
`Math.abs(actual - expected) > 1e-9` (or `Math.round` both sides and compare
`!==`) so any kilogram discrepancy fails closed.

### 4. Low — Persisted `MANURE_OVERFLOW` notice omits `enablingTool`

The notice literal in `advanceManureStorageNight`
(`src/farmbench/engine/manure-storage.ts:599-609`) has no `enablingTool`, whereas the
sibling `DEAD_STOCK_OVERDUE` notice in `src/farmbench/engine/predation.ts:1038-1053`
names `manage_predation`. Observation still projects the tool via
`noticeEnablingTool` (`src/farmbench/engine/observe-alerts.ts:5676`), so agent-visible
behaviour is correct, but raw persisted notices/archives lack the field.

Fix: add `enablingTool: 'manage_manure'` to the notice object in
`advanceManureStorageNight` (`manure-storage.ts:599-609`).

### 5. Info — Carcass/predation coupling only applies to herds with the predation seam

`predationIntroductionMultiplier` and the dead-stock overdue gate skip herds without
`herd.predation` (`src/farmbench/engine/predation.ts:1070-1071` and the `continue` at
`predation.ts:1029`). `uncollectedCarcassCount` and disposal compounding still work
without the seam (the Night finance pass loops every herd). This is the documented
opt-in design, recorded only so operators do not assume global carcass pressure.

Fix (only if global coupling is intended): remove the `current === undefined` early
return in `predationIntroductionMultiplier` and compute the carcass term from
`uncollectedCarcassCount(herd)` independently of the seam, leaving hygiene terms
seam-gated.

## Paths verified clean

- `advanceManureStorageNight` Night wiring (`finance-system.ts:184`), real herd-state
  accrual via `manureReconciliation().fillKg`, and headroom-proportional fill.
- `haulManure` conservation, haul cap, settled-lot minting and rejection codes
  (`INSUFFICIENT_INVENTORY`, `VALIDATION_ERROR`, `NOT_FOUND`, `ALREADY_CONTAINED`).
- `disposalCompoundCharge` geometric growth, 30,000c cap, per-Night idempotency, and
  `DISPOSAL_COMPOUND_PATHOGEN = 'enteric'` outbreak seeding.
- `predationIntroductionMultiplier` wiring into `advanceHerdDisease`
  (`livestock-tick.ts:1160`).
- Pre-overflow observation warning (`manureAlerts`, `daysToFull`, `manureReadiness`).


## Implementation status

Updated 2026-12-31. Every finding below is implemented and verified with the
targeted tests/probe named. No finding is left open.

| # | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| 1 | Medium | Implemented and verified | `src/farmbench/engine/manure-storage.ts` — new `MANURE_OVERFLOW_DUTY_CENTS_PER_KG` (50c/kg) charged in `advanceManureStorageNight` via `pay(..., 'fines')` whenever `clampLossKg > 0`, after the once-per-trigger fine | `tests/unit/engine/manure-storage.test.ts` → `sustained overflow keeps charging an ongoing duty` (cash falls on the second clamped Night); `probes/probe-pit-overflow-impl.seed1.ts` (days 2–5 clamp 2–5 kg and post the duty) | Sustained overflow past a full facility now costs an ongoing per-kilogram duty each Night instead of only the one-off entry fine |
| 2 | Low | Implemented and verified | `src/farmbench/engine/state/manure-invariants.ts` — `assertManureStorageMassConservation` throws `TypeError('manure storage mass ledger is missing')` when `massLedger` is absent and facilities exist | `tests/unit/engine/manure-storage.test.ts` → `mass conservation fails closed on missing ledger and sub-kg drift`; `probes/probe-pit-overflow-impl.seed1.ts` (`no-mass-ledger` rejected) | Legacy/persisted states with facilities but no ledger now fail closed |
| 3 | Low | Implemented and verified | `src/farmbench/engine/state/manure-invariants.ts` — exact mass comparison (`Math.abs(actual - expected) > 1e-9`) | Same regression test and probe (`sub-kg-drift` rejected) | A 0.5 kg drift is no longer accepted |
| 4 | Low | Implemented and verified | `src/farmbench/engine/manure-storage.ts` — `enablingTool: 'manage_manure'` added to both persisted `MANURE_OVERFLOW` notice literals (storage facility and herd-pool overflow) | `tests/unit/engine/manure-storage.test.ts` → `overflow notice names the enabling tool`; `probes/probe-pit-overflow-impl.seed1.ts` (`enablingTool: "manage_manure"`) | Raw persisted notices now name the enabling tool |
| 5 | Info | Implemented and verified | `src/farmbench/engine/predation.ts` — `predationIntroductionMultiplier` computes the uncollected-carcass term even when `herd.predation` is undefined; hygiene and disposal-method terms remain seam-gated | `tests/unit/engine/predation.test.ts` → `uncollected carcass pressure applies without a predation seam`; `probes/probe-pit-overflow-impl.seed1.ts` (`seamPresent: false`, 1 carcass raises multiplier by +0.05) | Carcass introduction pressure is now global; seam-only hygiene/disposal terms are unchanged |

Note on the audit probe: `probes/probe-pit-overflow.seed1.ts` now aborts during
`endPhase` because a post-audit livestock invariant (`herd head must equal the
living individual rows`, `src/farmbench/engine/state/invariants-livestock.ts:700`)
rejects the probe's head-only scaling. The probe was not rewritten; the fixes were
re-verified with `probes/probe-pit-overflow-impl.seed1.ts`, which leaves herd head
untouched.
