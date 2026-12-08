# Verification — processing / custom-slaughter farmer

## Fixed evidence setup

- Seed: 42 (brief default; persona suggests `--seed 1`)
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed**

## What was verified (source-verified)

| Claim | Read | Result |
|---|---|---|
| `send_to_processing` exposed and mutating | tools/registry/markets.ts:1304-1879 | Books receivable, removes head, books slot |
| `processorDeliveryAcceptance` has a live caller | markets.ts:1636; engine/livestock-processing.ts:964 | Yes — the prompt's "unwired helper" premise is false |
| `processorDeliverySlots` constrains | markets.ts:1473-1485; livestock-processing.ts:806 | Yes, `NO_DELIVERY_SLOT` when the pickup day is not assigned |
| Slot ledger persists | livestock-processing.ts:180-250; markets.ts:1817-1823 | Yes, but on the send day (F42-1) |
| `get_processor_queue` is state-backed | markets.ts:1938; registry-livestock-depth.ts:97 | Yes |
| Dressing/welfare change the receivable | markets.ts:1572-1727 | Yes |
| Receivable settles to cash on Night | market-system.ts:437, :1004-1053 | Yes, once, item removed |
| Caller price/grade ignored | markets.ts:1612-1622 | Yes, echoed as `ignoredArgs` |

## What could not be verified

- Actual dispatcher acceptance and cash delta for a send + pickup (no probe authorized).
- 365-day economic outcome.
- Whether a full-capacity future pickup day can actually be overbooked end to end (F42-1) — source-derived only.

## Evidence-class summary

- source-verified: all wiring claims and all five findings.
- committed-artifact: [[lat.md/livestock]], [[lat.md/livestock-systems]], [[lat.md/tool-plumbing]], [[lat.md/tests/unit-engine]].
- runtime-probed: none.
- historical: none relied upon.

## Commands/queries used

Read-only file reads and scoped content searches under `src/farmbench` and `lat.md` (`send_to_processing`, `settleDueProcessing`, `processorDeliveryAcceptance`, `processorDeliverySlots`, `processorSlotLedger`). No bash, no test runner, no model provider, no lat CLI.

## Enhancement pass

Re-verified against current source on 2026-12-08; runtime not re-probed.

| Claim | Query / read | Result |
|---|---|---|
| Slot ledger keyed on send day | read markets.ts:1469-1500, :1630-1648, :1813-1823; livestock-processing.ts:179-246 | Reproduced; same-day sends *are* counted together, cross-day future bookings are not |
| Acceptance helper live | read markets.ts:1636-1648; livestock-processing.ts:964-1024 | Reproduced |
| Rejection disclosures | read markets.ts:1488-1500, :1649-1662 | No `enablingTool` (F42-2) |
| Dressing shares inline | read markets.ts:1572-1610 | 0.62 / 0.74 / 0.72 literals (F42-3) |
| Queue read scope | read registry-livestock-depth.ts:97-137 | Plans from today only, ignores `processorSlotLedger` (F42-4) |
| `welfareMultiplier` semantics | read markets.ts:1712-1719, :1855-1871; livestock-processing.ts:1014-1016, :1136-1141 | Field is the acceptance welfare/weight multiplier; weight penalty is always zero on accepted loads (F42-5 corrected) |
| Evasion fine retention | read markets.ts:1419-1451, :1488-1500, :1769-1772; livestock-sale-gate.ts:327-383, :677-684 | Fine state dropped on later rejections (NEW-01) |
| Receivable settles on Night | read market-system.ts:436-437, :1004-1053 | Reproduced |

Grep/read queries used: `send_to_processing`, `processorBookedHead`, `withProcessorSlotBooking`, `processorDeliveryAcceptance`, `processorDeliverySlots`, `settleDueProcessing`, `evasionFinePosted`, `postEvasionFine`, `welfareMultiplier`, `transportPayoutMultiplier`.

Evidence-class summary for this pass: source-verified for all corrected/new claims; committed-artifact none newly relied on; runtime-probed none (no probe authorized).

What could not be re-verified: dispatcher acceptance and cash/head deltas (no probe), the 365-day outcome, and whether the overbooking scenario occurs under a given seed.
