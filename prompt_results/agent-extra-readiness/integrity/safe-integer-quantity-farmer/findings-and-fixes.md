# Findings and fixes — safe-integer quantity farmer

Severity order: Medium → Low. Tool-commit hub enforcement is fixed and runtime-probed; guard centralization and conversion rounding remain.

Evidence labels: **source-verified** = direct file/symbol read plus live-caller chain on current source; **runtime-probed** = fixed-seed `--seed 1` probe executed this session (see `evidence/probe-log.md`); **committed-artifact** = design contract from committed `lat.md`/`README.md`/source definitions.

---

## Q1 — Medium: assertSafeInteger is not the hub guard

**File/symbol:** `src/farmbench/core/money.ts#assertSafeInteger:22`; `src/farmbench/engine/state/invariants.ts#assertNonNegative:1244-1374` (inline check at `:1359-1374`)

**Live-caller chain:** Guard chain: `postLedgerEntry:185 → assertSafeInteger`; hub chain: `assertStateInvariants:113 → assertNonNegative:1359 → Number.isSafeInteger`. The two chains never meet.

**Evidence:** source-verified.

**Impact:** The documented single guard is not authoritative at the invariant boundary; strictness/messages can drift.

**Fix:** Have `assertNonNegative` and `assertFinance` call `assertSafeInteger(value,label)`/`assertNonNegativeInteger` from `core/money.ts`, and add a unit test that a fractional/unsafe field is rejected with the guard's typed error.

---

## Q2 — Medium: cwt/t conversions leave fractional kg in processedKg

**File/symbol:** `src/farmbench/engine/postharvest.ts#lotQuantityKg:184-216`; `#processLot:438,455,547`; `src/farmbench/engine/state/invariants-extra.ts#assertPostharvest:130-142`

**Live-caller chain:** `process_lot tool → postharvest.ts:421 → lotQuantityKg` (fractional) → `:438 consumedKg = Math.min(lotKg, Math.round(remaining))` → `:547 processedKg` → hub `assertPostharvest:134-140` (finite/non-negative only).

**Evidence:** runtime-probed: 1 cwt = 45.359237 kg, 1 short ton = 907.18474 kg; source-verified storage path.

**Impact:** A stored quantity violates the safe-integer contract when lot mass is fractional and below rounded capacity.

**Fix:** Round `consumedKg` at `:438` with `assertSafeInteger(Math.round(...))`, store whole kg in `processedKg` at `:547`, and validate with `assertSafeInteger` in `invariants-extra.ts:134-140`; add a seed-1 cwt-lot probe.

---

## Q3 — Low: workOrders.acres intentionally exempt

**File/symbol:** `src/farmbench/engine/state/invariants.ts#assertNonNegative:1343-1352` (fractionalLabels)

**Live-caller chain:** `assertNonNegative` adds `workOrders.*.acres` to `fractionalLabels`, checking only finite/non-negative.

**Evidence:** source-verified.

**Impact:** Not a money/inventory field; recorded so the exemption is not mistaken for an unchecked quantity.

**Fix:** None required; document the exemption in `lat.md/core-primitives.md#Money and rounding`.

---

## Now-fixed / verified-passing (not open findings)

- **Stale F3 (tool commits bypass safe-integer hub) — fixed:** `dispatcher.ts:1511-1527` validates at commit; runtime-probed hub rejects a fractional lot.
- **Partial fix:** `postharvest.ts:438,455` now rounds capacity/kept mass (stale F2 partially addressed), but the `Math.min(lotKg, ...)` path remains (Q2).
- **Pass — money postings:** `assertSafeInteger` applied to ledger lines and finance fields.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| Q1 | Medium | assertSafeInteger not used by the hub |
| Q2 | Medium | cwt/t conversions leave fractional kg in processedKg |
| Q3 | Low | workOrders.acres exempt by design |
