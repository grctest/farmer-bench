# Findings and fixes — safe-integer quantity farmer

Severity order: Medium → Low. Every finding cites a file/symbol pair with a live-caller chain or a seed-1 probe I actually ran (commands in [README.md](README.md)).

---

## F1 — Medium: `assertSafeInteger` is not the hub's guard

**File/symbol:** `src/farmbench/core/money.ts#assertSafeInteger:22` (live callers in `money.ts`, `core/units.ts:191-205`, `engine/financial-report.ts:186-215`, `engine/ledger.ts:185-186`, `engine/state/nav.ts:34,55-58`). `src/farmbench/engine/state/invariants.ts#assertNonNegative:1344-1358` re-implements the check with `!Number.isSafeInteger(value) || value < 0`.

**Live-caller chain:** hub = `assertStateInvariants:104 → assertNonNegative:1229 → values.filter(Number.isSafeInteger)`; guard = `postLedgerEntry:185 → assertSafeInteger`. The two chains never meet.

**Impact:** the documented single guard is not authoritative at the invariant boundary; the two checks could drift (e.g. strictness, message/format).

**Fix:** have `assertNonNegative` (and `assertFinance`) call `assertSafeInteger(value, label)` and `assertNonNegativeInteger` from `core/money.ts` instead of inline `Number.isSafeInteger` tests; add a unit test that a fractional/unsafe field is rejected with the guard's typed error.

---

## F2 — Medium: `postharvest.processedKg` permits fractional kg

**File/symbol:** `src/farmbench/engine/state/invariants-extra.ts#assertPostharvest:128-148` validates `processedKg` with `!Number.isFinite(kg) || kg < 0` at `:134-140`; `src/farmbench/engine/postharvest.ts#lotQuantityKg:184-216` returns fractional kg for `lb/cwt/t/bu` (`:194-207`), and `consumedKg`/`keptKg` at `:438,455` feed `processedKg` at `:547`.

**Live-caller chain:** `invokeTool → process_lot handler → postharvest.ts:421 → lotQuantityKg (fractional) → :438/:455 → :547 processedKg → hub assertPostharvest:134` (finite-only check passes).

**Probe:** `shortTonsToKilograms(1)=907.18474`, `hundredweightsToKilograms(1)=45.359237` — fractional intermediates confirmed. Direct hub on a fractional **inventory lot** threw, but `processedKg` was not injected, so this finding is source-verified plus conversion-probed, not a runtime-injected violation.

**Impact:** a stored quantity field violates the "every quantity stays a non-negative safe integer" contract; exact metrics accumulated across days can be fractional.

**Fix:** round `processedKg` entries with `assertSafeInteger(Math.round(kg))` at the write in `postharvest.ts:547` and validate them with `assertSafeInteger` in `invariants-extra.ts:134-140`; add a seed-1 probe processing a cwt lot and asserting `Number.isSafeInteger` on every `processedKg` value.

---

## F3 — Low: tool commits bypass the safe-integer hub

**File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore:1508,1560` (no `assertStateInvariants`); `state/invariants.ts#assertNonNegative:1267-1270,1344-1358`.

**Probe:** a state with `inventory.L-001.quantity = 1000.5` threw when passed directly to the hub, but the invalid state survived `createSession` + `soil_test` and threw only at `end_phase` (`out-hub.json`).

**Impact:** fractional/unsafe values can be committed and observed for a phase.

**Fix:** call `assertStateInvariants(nextState)` before `session.run = nextRun` in `invokeToolCore` and return `INVARIANT_VIOLATION` without committing.

---

## F4 — Low (scope note): `workOrders.acres` is intentionally exempt

**File/symbol:** `state/invariants.ts#assertNonNegative:1330,1345` adds `workOrders.*.acres` to `fractionalLabels`, checking only finiteness/non-negativity.

**Impact:** not a money/inventory field, so it does not contradict the stated lens; recorded so the exemption is not mistaken for an unchecked quantity.

**Fix:** none required; document the exemption in `lat.md/core-primitives.md#Money and rounding`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | `assertSafeInteger` is not used by the hub; hub re-implements safe-integer checks |
| F2 | Medium | `postharvest.processedKg` allows fractional kg (finite/≥0 only) |
| F3 | Low | Tool commits bypass the hub; fractional values survive until Night |
| F4 | Low | `workOrders.acres` exempt from safe-integer checks by design (scope note) |
