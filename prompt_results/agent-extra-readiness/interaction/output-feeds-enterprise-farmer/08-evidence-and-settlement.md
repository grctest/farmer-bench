# 08 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that output is minted once,
consumed once and settled, or is the mechanic cosmetic?

## Contract

- `get_observation` returns the observation (including `lineage` while the source lot
  exists), `get_inventory` returns lots, `get_value_added_status` reports batches and
  finished lots, `get_enterprise_status` reports energy sites and digestate lots.
- Settlement is posted to the ledger; `assertLedgerBalanced` checks debits = credits
  and per-account once keys.
- Night passes (`advanceProcessingNight` from `labor-system.ts:565`,
  `advancePostharvestNight` from `labor-system.ts:567`) age lots and write down
  inventory.

## Evidence (`--seed 1`)

### Short loop through real phase advances

Probe: `probes/probe-07-loop-reconciliation.seed1.ts` →
`probes/probe-07-loop-reconciliation.seed1.json`.

- Day-1 operations: built a canning line and a wash/pack line, processed a raw tomato
  lot and a raw corn lot.
- Phase codes: 3 × `end_phase` `OK`, then the session entered the reflection window
  (4th `end_phase` `PHASE_NOT_ALLOWED`), then `end_day` `OK` closed reflection and
  moved to day 2 morning (tick 4).
- Ledger balanced after the turnaround and after settlement
  (`assertLedgerBalanced` → no error).
- After the turnaround: both output lots still present, zero-quantity lots 0, cash
  consistent with postings.
- Settlement on day 2: `sell_product` of the processed canning lot → `OK` (90 kg,
  108,000 c), lot removed. On the evening fixture, `sell_spot` of the graded corn lot →
  `OK` (97 kg, 22,892 c gross, 22,835 c net), lot removed.
- Final: lot count 4 (back to opening count), cash 5,521,079 c, ledger balanced,
  0 zero-quantity lots.
- `get_observation.lineage` exposes `sourceLotId → outputLotId` while lots exist
  (probe 02); after a full source consumption the link is present as ids but the herd
  lineage is lost (probe 06).

### Year scale — limitation recorded

A full 365-day live dispatcher year was **not** replayed here (the parent instruction
notes ~10s+ per simulated day; probes 04 and 07 already spent ~10–16s on short
fixtures). Instead:

- The committed `docs/reference/scripted-year-baseline.json` seed-1 attempt reports:
  `outcome: completed`, `openingNavCents: 35,110,638`, `terminalNavCents: 12,064,668`,
  `profitCents: -23,045,970`, and **`harvestedCropLots: 0`**. That means the committed
  year-scale reference does **not** exercise a harvest → processing → settlement loop,
  so it cannot serve as year-scale evidence for this lens.
- Probe 04 moves the clock directly to the published settlement day for energy
  (`clockAtTick(1456)`, day 365 morning) and uses per-day clock fixtures for digestate
  depletion; these are fixed-seed state fixtures, not a continuous year.

**Conclusion for this stage:** the observable evidence at `--seed 1` proves the loop is
live and settles on short horizons, but there is no committed year-scale artifact that
exercises this lens. A continuous 365-day probe remains an environment limitation, not a
passing claim.

## What works

- Every mint/consume/settle step is observable through public read tools and the
  transcript.
- Ledger balance holds after processing and settlement.
- Night passes did not duplicate or resurrect lots in the short loop.
- The committed `docs/reference/scripted-year-baseline.json` exists and is deterministic,
  but its seed-1 attempt harvests 0 crop lots.

## What is broken / missing for an AI agent

1. The committed year-scale reference artifact has `harvestedCropLots: 0`, so there is no
   year-scale proof that the output-feeds loop is exercised. This is a benchmark-evidence
   gap (not a runtime bug).
2. The `end_phase` reflection window is returned as `PHASE_NOT_ALLOWED` on the 4th call,
   which can look like a failure to an agent that does not call `end_day`; the session
   does accept `end_day` next. It is close to documented behaviour but the error code
   could name the reflection window more rather than `PHASE_NOT_ALLOWED`.

## Verdict

**Loop is live and settles at `--seed 1`; year-scale evidence is unavailable in this
environment and the committed seed-1 reference does not exercise harvest.**

