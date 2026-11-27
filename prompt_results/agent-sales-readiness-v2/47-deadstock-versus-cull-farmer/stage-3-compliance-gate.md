# Stage 3 — Compliance gate

Non-compliance with the disposal window is not merely logged: the live `husbandry_task dispose` path applies a 15,000¢ fine plus a health penalty, and a realism-v1 night pass compounds lateness. A separate published 22,000¢ dead-stock duty has no live payer.

## What works

- `disposalClock` returns `DISPOSAL_LATE` with `fineCents = LATE_DISPOSAL_FINE_CENTS = 15_000` (`src/farmbench/engine/livestock-husbandry.ts:994-995,1043-1049`) when the elapsed hours exceed the deadline.
- `husbandry_task dispose` posts method costs (1,500¢ compost / 5,000¢ renderer via `payCost` at `src/farmbench/tools/registry/animal-care.ts:389-420`) plus the late fine, and records a `dispose` care task so subsequent compliance reads see it.
- `advanceDisposalCompounding` posts a bounded `fines`/`cash` pair, records a neighbour complaint, and seeds a `disposal.avian` outbreak when enabled (`livestock-husbandry.ts:1163-1232`); it is wired into Finance Night (`src/farmbench/engine/finance/lifecycle-night.ts:11,41`).
- `sales.disposal[].disposed` is derived from the same care-task ledger (`observe-views.ts:577-580`), so compliance state is observable after the agent acts. [[lat.md/environmental-systems#Waste handling]]

## What is broken or missing for an AI agent

- **Wrong deadline at the gate (Stage 2).** The fine is real but keyed to 48 h for every carcass.
- **Published duty is uncharged.** `WasteDutyKind` includes `'dead_stock'` and `DUTY_COST_CENTS.dead_stock = 22_000` (`waste-system.ts:43,57`), but `wasteDutyCostCents` (`:97`) has no production caller outside a local sum at `:265` and a public re-export; the nightly waste pass (`advanceWasteNightTick`) handles collections and spills only. [[lat.md/finance-night#Night finance internals]]
- `compost` requires a bedding task within 30 days (`animal-care.ts:395-407`), returning `COMPOST_COLD` otherwise — a real gate, but not advertised in observation.

## How to fix

- Make the fine use state-derived severity (Stage 2) and echo `fineCents`, `deadlineHours` and `disposed` in the `husbandry_task dispose` result.
- Decide and document whether the 22,000¢ dead-stock duty is charged in `standard`; if so, call `wasteDutyCostCents('dead_stock')` from the night pass with a documented interaction against the renderer fee to avoid double-charging.

## Evidence

Source-verified: `livestock-husbandry.ts:994-995,1043-1049,1152-1232`; `animal-care.ts:357-420`; `waste-system.ts:43,57,97,265`; `finance/lifecycle-night.ts:11,41`; `observe-views.ts:577-580`. Runtime probe unavailable (F-09).
