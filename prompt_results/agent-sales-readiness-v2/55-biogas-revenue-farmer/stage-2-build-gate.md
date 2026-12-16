# Stage 2 - Build gate

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/diversified-enterprises.ts#buildDigester` (1066-1199), `DIGESTER_MIN_HEAD` (260), `#powerAvailable` import (`power-system.ts:233`), `src/farmbench/tools/registry/diversification.ts#build_digester` (325).

## What works

- Herd gate: total head below `DIGESTER_MIN_HEAD` (100) is refused with `SCALE_NOT_MET`, the required/current head and `enablingTool: 'buy_livestock'`.
- Power gate: `powerAvailable(state)` must be true (grid up, or a usable generator covering load), else `PRECONDITION_FAILED` with `reason: 'power_unavailable'` and two enabling tools.
- One digester only (`ALREADY_BUILT`), cash required, replay refused through two ledger once keys.
- Construction posts capital to `equipment`/`cash` and a 10% decommission debit to `losses`/`accounts_payable`, and adds a structure with 60% resale.

## What is broken

Both gates are checked only at construction. After the build, selling the herd or losing power has no effect on the digester's revenue (stage 3-4).

## Fix

Document that the gates are build-time only, or apply a power/herd factor at settlement.
