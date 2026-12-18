# Flip-and-liquidation farmer - re-run report

Prompt: `prompts/testing_prompts/49-flip-and-liquidation-farmer.md`
Scope: terminal economics - same-window flip margin, forced-liquidation
haircut, basis parity, quote authority, clawback/reconciliation.
Re-run against current source on 2026-12-18, seeds `1`, `2`, `42`.

## Verdict

**No final-window flip profit and no caller-price settlement were found; the
forced-liquidation basis is haircut once and cannot beat the holding mark on the
states probed. Two parity/audit gaps remain.** The sale price is engine-derived
and a caller price argument is rejected outright. Round trips are loss-making
under a normal book. The score's forced basis, however, does not carry the
deferred-sale clawback and accrued liabilities that terminal settlement
subtracts, and the dual-basis audit pair mixes an NPC-capacity adjustment
computed from the selected basis into the other basis.

- Findings: 4 Low (clawback gap, dual-basis parity, conditional
  structure-condition asymmetry, crossed-quote helper) and 2 Info.
- Technical result: haircut applied once; bankruptcy authoritative; settlement
  posting balanced; ledger balanced.
- Economic result: **not applicable** - terminal-economics test, not a
  production strategy. No scored run was made; the probes used real opening
  states and pure pricing helpers.

## Evidence posture

Source-first over `engine/scoring.ts`, `engine/market-sale-paths.ts`,
`engine/state/nav.ts`, `engine/ledger.ts`, `engine/transaction-friction.ts`,
`tools/registry/markets-tool-sell-spot.ts` and `season/attempt.ts`, plus cheap
runtime probes on `createRun({seed})` states and pure pricing helpers. Labels:
`source-verified (file:line)`, `runtime-probed`, `historical`.

## Documents

| File | Surface |
| --- | --- |
| [01-margin-and-flip.md](01-margin-and-flip.md) | Zero-profit margin, round-trip friction, caller price rejection |
| [02-terminal-basis-and-haircut.md](02-terminal-basis-and-haircut.md) | Basis selection, haircut once, dual-basis parity, structure-condition add-back |
| [03-quote-authority-and-settlement.md](03-quote-authority-and-settlement.md) | Engine quote authority, terminal settlement, clawback, ledger balance |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with file/symbol fixes |
| [verification.md](verification.md) | What was verified, what was not, commands used |

## Key sources

- `lat.md/design-decisions.md#Gameability resistance`
- `lat.md/scoring.md#NAV and outcomes`
- `lat.md/finance.md#Ledger`
- `lat.md/events-markets.md#Markets and prices`
- `lat.md/season-workflows.md#Cost and closure reporting`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`,
  `#terminalLiquidationBeatsHolding`, `#FORCED_LIQUIDATION_HAIRCUTS`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
- `src/farmbench/engine/state/nav.ts#navFor`
- `src/farmbench/engine/ledger.ts#assertLedgerBalanced`
