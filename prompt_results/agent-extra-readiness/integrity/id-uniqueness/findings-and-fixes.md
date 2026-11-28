# Findings and fixes — id-uniqueness farmer

Severity order: Medium → Low. Duplicate-id rejection at tool commit and monotonic machine/herd ids are live; residual allocators remain.

Evidence labels: **source-verified** = direct file/symbol read plus live-caller chain on current source; **runtime-probed** = fixed-seed `--seed 1` probe executed this session (see `evidence/probe-log.md`); **committed-artifact** = design contract from committed `lat.md`/`README.md`/source definitions.

---

## I1 — Medium: array.length + 1 minting still recycles ids

**File/symbol:** `src/farmbench/tools/registry/labor.ts:594` (`W-${existing.length + 1}`); `src/farmbench/tools/registry-work-orders.ts:824`, `src/farmbench/engine/agronomy.ts:811`, `src/farmbench/tools/registry/scheduler.ts:773,877`, `src/farmbench/tools/registry/machinery.ts:3003` (`WO-...length + 1`); `src/farmbench/engine/ledger.ts:191` (`POST-...length + 1`)

**Live-caller chain:** `invokeTool → hire_worker → 'W-' + workers.length + 1`; `fertilise_field → createFertilizerWorkOrder → WO-${state.workOrders.length+1}`; `postLedgerEntry → POST-${postings.length+1}`. `nextSequenceNumber` (`core/ids.ts:117-131`) is used only for machinery/herds.

**Evidence:** source-verified (full `length + 1` inventory); prior seed-1 machine/herb probe showed no reuse on the fixed paths.

**Impact:** A removed worker/work-order/posting can be reissued the same sequence after a sell/re-buy pivot; the hub detects duplicates only after the fact.

**Fix:** Route every `array.length + 1` id derivation through `nextSequenceNumber` (or a monotonic counter in state), and add a seed-1 test selling/re-buying a machine, herd and removable worker while asserting no id reuse.

---

## I2 — Low: lowest-unused allocator can recycle removed control ids

**File/symbol:** `src/farmbench/core/ids.ts#uniquePrefixedId:190-200`; `src/farmbench/engine/wildlife.ts#installWildlifeControl:614` (`WC-###`)

**Live-caller chain:** `installWildlifeControl → uniquePrefixedId('WC', taken)` scans for the lowest free `WC-###`; a removed control whose id is still named by a notice can be reissued.

**Evidence:** source-verified; no control-removal path was observed, so this is an identified risk, not an observed collision.

**Impact:** Cross-record references could become ambiguous if a control id is recycled.

**Fix:** Use highest-used+1 for `WC` ids (retain a monotonic counter) and add a probe that removes/expires a control then asserts the new id is distinct.

---

## Now-fixed / verified-passing (not open findings)

- **Stale F2 (duplicate-id gate bypassed at tool commit) — fixed:** `dispatcher.ts:1511-1527` validates `nextState` with the hub; runtime-probed via injected invariant violation.
- **Pass — monotonic machine/herd ids:** `nextSequenceNumber` live at `machinery.ts:294` and `registry-livestock-sales.ts:1670`.
- **Pass — notice dedup:** `uniqueNoticeId` live across all notice producers.
- **Pass — hub coverage:** `assertUniqueIds:1093-1173` covers all documented collections on every boundary.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| I1 | Medium | array.length + 1 minting still recycles ids |
| I2 | Low | uniquePrefixedId can recycle removed WC ids |
