# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that output is minted once, consumed once and settled — or is the mechanic cosmetic?

## Intended contract (docs)

`lat.md/simulation.md#Tick ordering` says one canonical order runs 1460 phase ticks per year; `lat.md/scoring.md#NAV and outcomes` reads balances into score; `lat.md/design-decisions.md#Evidence over claims` requires collected artifacts rather than prose. `lat.md/crop-operations.md#Value-added processing` notes `advanceProcessingNight` applies one shelf-life haircut; `lat.md/enterprise-economics.md#Diversified enterprises` promises once-per-year energy settlement.

## What works

- `bun run farmbench smoke --seed 1` advanced 4 phases; `bun run farmbench run --seed 1` completed 1460 steps with `finalHash 5be0f980…` and `navCents 20052656` — a reproducible no-op year.
- `--seed 1` persona year (`probe-loop.ts#yearEvidence`): build line → process 60 kg milk → 7 kg `processed_cheese` → sell for 59,500c on day 1, then 1460 `endPhase` ticks. Final state had exactly three cheese-named ledger postings — `Processing line: Farmhouse cheese`, `Value-added processing: Farmhouse cheese`, `Direct sale Direct local buyer: processed_cheese` — no repeat sale, no second batch, and one spoiled batch after shelf life. This is observable, once-only settlement evidence, not a cosmetic notice.
- `get_value_added_status` reported the engine price (8,500c/kg) and expected revenue; the ledger, cash and NAV all moved through the real `postLedgerEntry` path. Diversified energy settlement likewise produced one 48,000c posting with `ALREADY_SETTLED` on repeat.

## What is broken or missing for an AI agent

- **The evidence also shows the mint:** the year probe ended with `zeroQtyLots ['LOT-MILK-Y','VAL-LOT-…']` and a 7 kg output lot at quantity 0. The settlement trail is truthful about cash but not about inventory value: the +51,500c class of value jump (Stage 2) has no ledger posting, so an agent reconciling cash against inventory cannot explain NAV.
- No tool emits a "minted once / consumed once / settled" receipt tying `sourceLotId → outputLotId → sale posting`; `get_value_added_status` lists batches and finished lots, and `get_inventory` lists lots, but the agent must join them by hand. `src/farmbench/engine/observe.ts#buildObservation` has no `valueAdded` key on a fresh run and no cross-enterprise settlement view.
- `advanceProcessingNight` spoiled the batch once but left the zero-qty output row and a `spoiled: true` batch record; `get_value_added_status` still reports `expectedRevenueCents` from price × quantity (0 for a spent lot), which is fine, but the spoiled history is only in state.
- `settleEnergyContracts`/`settleBiogasRevenue` have no automatic night caller, so the once-per-year evidence exists only if the agent explicitly invokes those tools; a passive 365-day year settles nothing.

## Fix

1. Add a read-only `get_output_settlement` tool (or extend `get_value_added_status`) that returns, per batch, `sourceLotId`, `outputLotId`, `consumedUnits`, `postedCostCents`, `salePostingCount`, `spoiled`, and a boolean `valueConserved`, so the mint-once/consume-once/settled claim is a single observable record.
2. Post the value transfer (Stage 2/3 fixes) so the year's ledger reconciles with NAV, and remove zero-qty rows (Stage 5/7 fix) so the terminal inventory has no phantom lots.
3. Either call `settleEnergyContracts`/`settleBiogasRevenue` from a night system once per year, or surface an unclaimed-revenue deadline in `buildObservation` so an agent cannot silently forfeit it.

## Evidence citations

`src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight:502`; `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts:547`, `#settleBiogasRevenue:732`; `src/farmbench/engine/observe.ts#buildObservation:667`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `--seed 1` probes `smoke`, `bun run farmbench run --seed 1`, `yearEvidence.mid/end`, and probe fields `cheesePostings`, `zeroQtyLots`, `spoiledBatches`.
