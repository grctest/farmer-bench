# 03 — Specialty post-harvest

## Question

Does specialty processing mint one sellable lot without duplicating the source?

## Contract

- Tool endpoint: `process_harvest_lot` in
  `src/farmbench/tools/registry/crop-animal-expansion.ts` (`order: 142`), which calls
  `src/farmbench/engine/postharvest.ts#processHarvestLot` at line 117.
- Line build: `build_postharvest_line` → `postharvest.ts#buildPostharvestLine`
  (order 141); one owned line per kind, plus a NAV structure.
- The engine refuses a zero-quantity lot, a lien-blocked lot, a crop-share reserved lot,
  a non-flower lot on a flower line, and any lot already stamped graded/processed
  (`gradedAtYearIndex`, `gradedShelfLifeDays`, `sourceLotId`, `processedFromLotId` →
  `ALREADY_GRADED`).
- Consumption is direct array replacement in `postharvest.ts` (raw lot removed when
  fully consumed, else reduced to a positive remainder) — it does not go through
  `consumeInventoryQuantity` but still removes the source atomically.
- The graded lot is stamped with a unique `*-GRADED` id, `gradedShelfLifeDays = 7`,
  `sourceLotId`, grade/premium and `valueCents`. `advancePostharvestNight` ages it;
  `gradedLotSaleGate` blocks it after expiry.

## Evidence (`--seed 1`)

Probe: `probes/probe-03-postharvest.seed1.ts` →
`probes/probe-03-postharvest.seed1.json`.

1. Built `wash_pack` line (`build_postharvest_line` → `OK`, id `POST-0-1`).
2. `process_harvest_lot` on `L-RAW-TOMATO` (100 kg, 20,000 c) → `OK`,
   `lotId: L-RAW-TOMATO-GRADED`, cost 2,500 c, premium 3,492 c.
   - Graded lot: 97 kg (3% trim), value 22,892 c, grade A, `gradedShelfLifeDays: 7`,
     `sourceLotId: L-RAW-TOMATO`.
   - Source lot is gone (`sourceRemoved: true`); exactly one graded lot exists.
   - No zero-quantity lots.
3. Second pass on the graded lot: the engine refuses the mutation, but the tool surface
   returns **`HARNESS_ERROR`** (`tool process_harvest_lot returned unregistered result
   code ALREADY_GRADED`, `harness: true`). The no-double-mint invariant holds, but the
   refusal is misclassified. See finding F1.
4. Re-running on the consumed `L-RAW-TOMATO` returns `NOT_FOUND` (`UNKNOWN_ID`).
5. Partial capacity on `L-RAW-BIG` (4,500 kg into a 4,000 kg/day line) → `OK`, graded
   4,000 kg-minus-trim lot, raw remainder 600 kg worth 120,000 c; no zero-quantity lot.
6. `get_postharvest_status` reports the line, remaining capacity (0 after the partial
   pass) and both graded lots.

## What works

- One source becomes one sellable graded lot; the source is cleared atomically.
- Graded id collision avoidance appends a unique suffix for partial passes.
- Dated shelf life, expiry gate and disposal exist: `dispose_expired_finished_good`
  routes `*-GRADED` ids to `disposeExpiredGradedLot` and removes the lot at a posted
  disposal cost (verified in probe 06: `disposeExpired: OK`, lot count 0 afterwards).
- No zero-quantity residue.

## What is broken / missing for an AI agent

1. **Unregistered refusal codes from `processHarvestLot`.** `ALREADY_GRADED` and
   `INVALID_UNIT` (postharvest.ts lines 560, 581, 603, 629) are not registered in
   `src/farmbench/tools/tool-codes.ts`. The dispatcher converts them to
   `HARNESS_ERROR` and marks the session with a harness fault. Probe 03 and probe 06
   confirm both. See finding F1.
2. **Graded lot does not carry `sourceHerdId` / `origin`.** `processHarvestLot` copies
   `seedLotId` but not herd provenance; `gradedLotSaleGate` only reads `lot.sourceHerdId`.
   This is the same provenance seam as finished goods (finding F2). For crop lots the
   field is usually absent, but if a lot with herd provenance is graded the link is lost.
3. **`process_harvest_lot` result is terse** (`costCents`, `premiumCents`, `lotId`) but
   includes the graded id, so the output is reachable; no additional blocker here.

## Verdict

**Works functionally; the unregistered-code classification is an agent-facing defect.**

