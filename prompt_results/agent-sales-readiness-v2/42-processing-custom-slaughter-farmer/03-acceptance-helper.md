# Stage 3 — Acceptance helper

Question: does `processorDeliveryAcceptance` have any live caller, or is the advertised helper
unwired?

## What works

- **source-verified** It is live, at two call sites:
  - `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1721-1745`), and
  - the livestock-depth processing action
    (`src/farmbench/tools/livestock/registry-livestock-depth.ts:677`).
- **source-verified** It checks clinical sickness, quarantine, withdrawal, welfare below the processor floor, under/overweight, past slot and the persisted slot-ledger capacity (`src/farmbench/engine/livestock-processing.ts:966-1005`).
- **source-verified** It returns `accepted`, `reasons` and a bounded `weightPenalty` (`:1002-1015`), and the tool turns a rejection into `DELIVERY_REJECTED` with the reasons.
- **source-verified** `processorDeliverySlots` is likewise live (`markets.ts:1558`, `registry-livestock-depth.ts:114`, `:721`).

## What is broken

- **source-verified** The tool routes a `DELIVERY_REJECTED` but does not include an `enablingTool` for treat/quarantine/withdrawal cases, so the agent must guess (`manage_dairy treat_mastitis`, vet, etc.).

Fix: attach an enabling tool per rejection reason.
