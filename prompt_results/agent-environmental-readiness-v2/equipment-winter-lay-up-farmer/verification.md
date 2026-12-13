# Verification

Method, evidence and limits for the winter lay-up audit.

## Method

- Read-only inspection of `/workspace/farmer-bench` (`src/`, `lat.md/`, `docs/reference/`, `tests/`).
- No application run, dispatcher probe, test suite, check chain or model provider (batch rules). Fixed setup if runtime were used: seed 1, current single ruleset, standard opening, 365 days. Not executed - **not re-probed**.

## Evidence per finding

| Id | Class | Re-checked in current source |
|---|---|---|
| EWL-01 | source-verified | yes - `machinery-system.ts:2476-2512`; `machinery-logistics.ts:1564-1800` |
| EWL-02 | source-verified | yes - `machinery-system.ts:2478-2479,2606-2620`; `machinery.ts:1589-1602` |
| EWL-03 | source-verified | yes - `machinery-system.ts:2530-2545`; `effects.ts:126-141` |
| EWL-04 | source-verified | yes - `machinery-system.ts:2442-2474,2656,2693-2705` |
| EWL-05 | source-verified | yes - `machinery-system.ts:2514-2522`; `machinery-logistics.ts:1660-1675` |
| EWL-06 | source-verified | yes - `machinery-system.ts:2666-2670` |
| EWL-07 | source-verified | yes - `machinery-logistics.ts:1803-2010` |
| EWL-08 | source-verified | yes - `lifecycle-drivers-environmental.ts:1034-1040,771-772,544-558,1950-2100` |
| EWL-09 | source-verified | yes - `machinery-logistics.ts:1576-1800`; `machinery-system.ts:2537-2542` |

## Checks that pass

- `lay_up_machine` is registered, validates the shed, refuses low cash and busy machines, posts the 8,500-cent balanced entry, stamps protective fields and emits a notice (`src/farmbench/tools/registry/machinery-logistics.ts:1564-1800`).
- The Night pass stores eligible machines behind the same shed-capacity and cover rules and posts the same cost (`src/farmbench/engine/machinery-system.ts:2476-2595`).
- Cold exposure is skipped while cover is active, once per machine-day, and writes condition plus resale (`machinery-system.ts:2606-2705`; `src/farmbench/engine/machinery.ts:301-330`).
- Sprayer lay-up records a drained tank and segregated chemicals and drains carried boom residue.
- Recovery paths exist (`unlay_machine`, `draw_machine_from_layup`).

## Not verified

- The actual cold loss, storage cost and NAV of a season (no 365-day run).
- Whether a covered shed exists and has space in the standard opening.
- The exact cash guard behavior at Night under low cash (source shows no guard; not run).

## How to re-verify after fixes

1. Seed 1, low cash: advance to the freeze window and check that no lay-up posting drives cash negative and a deferral notice appears.
2. Request lay-up through the tool with a shed that later fails; check for a cover-lost notice and resumed cold exposure.
3. Run the 365-day lay-up-vs-neglect arms and compare condition, cost and NAV.
