# Testing prompt: The flip-and-liquidation farmer

Audit of `prompts/testing_prompts/49-flip-and-liquidation-farmer.md` against the
`lat.md` design docs, the current `src/` tree and a fixed-seed (`seed 1`) local
dispatcher probe. No live model provider was invoked.

## Final verdict (post-implementation)

**Pass** — both findings from the original audit are implemented and verified:

- The live attempt path now computes deferred-sale exposure from persisted
  receivables and passes it (with the absolute terminal/liquidation day) into
  `terminalSettlementPosting`, so forced-basis attempt manifests carry a
  non-zero `terminalSettlement.settlement.deferredSaleClawbackCents` whenever
  deferred receivables exist.
- `scoreFarmRun` now applies a basis-specific NPC occupancy adjustment, so the
  holding and forced marks are outcome-invariant for the same terminal state
  (`holdingOutcomeDeltaCents: 0`, `forcedOutcomeDeltaCents: 0`).
- No medium or low findings remain open. The core terminal-economics defences
  (zero-profit margin, one-pass forced haircut, quote authority, balanced
  settlement ledger, no liquidation gain over holding) still hold.

`SCORING_POLICY_VERSION` is bumped to `farmbench-scoring-v5` for the parity
change. See [findings-and-fixes.md](findings-and-fixes.md) for the per-finding
implementation status and [verification.md](verification.md) for the exact
commands and results.

## Original audit verdict

**Pass with gaps** — the terminal-economics defences hold in the engine, with one
medium wiring gap and one low parity drift:

- The zero-profit margin holds for spot and used-machine flips, and the executed
  `terminal_liquidator` exploit bot passes (`marginHeld: true`).
- Forced liquidation applies each documented haircut once per bucket and
  `terminalLiquidationBeatsHolding` is `false`.
- Quote authority is enforced: a caller price is refused (`INVALID_SALE` /
  `CALLER_PRICING_IGNORED`) and the engine quote settles the sale.
- Terminal settlement posts a balanced ledger and returns no payout outside the
  `LIQUIDATION_WINDOW_DAYS` window.
- **Gap (medium):** the documented deferred-sale clawback is never populated on
  the live attempt path — `terminalSettlementPosting` is called with no config,
  so `deferredSaleExposureCents` is always `0` and the clawback is analytical
  only.
- **Drift (low):** `scoreFarmRun` derives the NPC occupancy adjustment from the
  policy-selected basis and applies it to both `terminalBases.holding` and
  `terminalBases.forced`, so the same terminal state reports a holding basis that
  differs by 7,723c between `completed` and `bankrupt`.

## Evidence classes

- `doc-verified` — requirement read in `lat.md` / `README.md`.
- `source-verified` — named implementation inspected in `src/`.
- `runtime-probed` — fixed-seed (`seed 1`) local probe executed; observed values
  recorded in [probes/probe-flip-liquidation.seed1.out](probes/probe-flip-liquidation.seed1.out).
- `unverified` — no claim made.

## Report contents

- [verification.md](verification.md)
- [01-margin-and-flip.md](01-margin-and-flip.md)
- [02-terminal-basis-and-haircut.md](02-terminal-basis-and-haircut.md)
- [03-quote-authority-and-settlement.md](03-quote-authority-and-settlement.md)
- [04-basis-parity.md](04-basis-parity.md)
- [05-no-clawback-gap.md](05-no-clawback-gap.md)
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with
  file/symbol-level fixes

## Probe

- Script: [probes/probe-flip-liquidation.seed1.ts](probes/probe-flip-liquidation.seed1.ts)
- Output: [probes/probe-flip-liquidation.seed1.out](probes/probe-flip-liquidation.seed1.out)
- Run: `bun prompt_results/testing-readiness/flip-and-liquidation-farmer/probes/probe-flip-liquidation.seed1.ts`
- Post-implementation probe: [probes/probe-flip-liquidation-fixes.seed1.ts](probes/probe-flip-liquidation-fixes.seed1.ts)
  → [probes/probe-flip-liquidation-fixes.seed1.out](probes/probe-flip-liquidation-fixes.seed1.out)

## Scope

Agentic farming operations and terminal scoring only. The farmer's home life and
post-death succession planning were not exercised. No source, catalog, config or
`lat.md` file was modified.

## Prior reports

The previous reports in this folder (`README.md`, `verification.md`,
`01-margin-and-flip.md`, `02-terminal-basis-and-haircut.md`,
`03-quote-authority-and-settlement.md`, `findings-and-fixes.md`) were overwritten
with this re-derived pass. No `prior/` or `probes/` directory existed before this
run; the new `probes/` folder is probe evidence only.

