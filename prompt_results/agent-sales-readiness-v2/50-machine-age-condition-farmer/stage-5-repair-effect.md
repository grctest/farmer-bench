# Stage 5 — Repair effect

Repairs now genuinely compound NAV: the dealer cash quote is struck against the machine's *current resale* basis while the asset uplift uses the full-condition basis, so `repairNetNavCents` is positive below condition 100. This resolves v1's neutrality finding, but the realized cash on exit still lags the NAV gain.

## What works

- `repairMachine` (`src/farmbench/engine/machinery.ts:244-253`) routes through `withRecomputedResale`, raising `resaleValueCents` from the stable basis at the restored condition.
- `repairValueGainCents` (`:599-613`) = `resaleValueAtCondition(restored) − resaleValueAtCondition(current)`; `repairNetNavCents` (`:615-623`) subtracts the cash cost.
- `dealerRepairQuoteCents` (`:586-594`) calls `repairQuoteCents` with `resaleValueAtCondition(machine, machine.condition)` rather than the full basis, so cash cost is lower than the asset uplift for a low-condition machine; `repair_machine` uses it at `tools/registry/machinery-repair.ts:181-183`.
- Result data echoes `publishedQuoteCents`, `valueBasisCents`, `valueGainCents`, `netNavCents`, `downtimeDays` and `vendor` (`machinery-repair.ts:270-283`). [[lat.md/machinery-labor#Machinery wear]]

## What is broken or missing for an AI agent

- **Repairs make a machine `outOfService` until `readyTick`** (`machinery-repair.ts:205-209`), a cost not included in `netNavCents`.
- **NAV gain does not translate to cash on exit.** `machineSaleQuoteCents` applies a 0.25 haircut and hours/age wear (`machinery.ts:1132-1139`), so the resale delta after repair is smaller than the NAV delta; a repair can raise NAV while lowering net cash after cost.
- **Yard repair is half-price but needs parts/crew** (`machinery-repair.ts:105-153,181-190`); observation does not advertise those prerequisites.

## How to fix

- Include `downtimeDays`/`readyTick` and `expectedSaleDeltaCents` in the repair result so the agent can assess cash recovery, not just NAV.
- Add a seed-1 dealer-vs-yard NAV/cash counterfactual and advertise yard prerequisites in `sales`/opportunities.

## Evidence

Source-verified: `machinery.ts:244-253,566-623,1132-1139`; `tools/registry/machinery-repair.ts:105-153,181-190,205-209,270-283`. Runtime probe unavailable (F-08).
