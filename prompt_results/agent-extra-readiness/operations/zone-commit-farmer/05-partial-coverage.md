# 05 — Partial coverage

## Question
Is a zone commit refused until its coverage is fully applied?

## Documented intent
`lat.md/scheduler.md#Coverage and zones`: `isZoneComplete` decides closure at 100% and `commitZone` refuses incomplete zones.

## Source-verified trace
`src/farmbench/engine/scheduler/work-orders.ts#isZoneComplete:1081-1083` uses `zoneProgressOf >= 100`; `#isOrderCoverageComplete:1086-1089` uses `doneAcres >= acres - 1e-9`. `advanceWorkOrder` fills zones in order and snaps float residue at the boundary (`:976-997`). `applyZoneCompletion` throws on an incomplete zone (`zone-commit.ts:71-73`) and `commitZone` throws likewise (`work-orders.ts:1113-1115`). `assertCoverageInvariants` runs at `work-orders.ts:966` and `:1056`, and now also from `src/farmbench/engine/state/invariants.ts:154-163` on every `runTick` (see prompt 12 — **now fixed**).

## Verdict
**WORKS (source-verified).** The commit gate is authoritative; partial coverage is recorded but cannot be committed early.

## Fix
None here.

**Evidence:** source-verified (`work-orders.ts#isZoneComplete`, `#advanceWorkOrder:976-1057`, `zone-commit.ts:71-73`, `invariants.ts:154-163`).
