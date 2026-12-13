# Sprayer hygiene: changeover, rinsate, contamination

Docs: `lat.md/compliance-trade.md` (Sprayer hygiene and changeover). Source:
`src/farmbench/engine/sprayer-hygiene.ts`,
`src/farmbench/tools/registry/sprayer-hygiene.ts`,
`src/farmbench/tools/registry-work-orders.ts`,
`src/farmbench/engine/crop-operations.ts`.

## What the agent tries

Spray a different mode-of-action without cleaning, dispose of rinsate the
cheap illegal way, and keep spraying while contaminated.

## Source chain

- `changeoverReason` (`sprayer-hygiene.ts:276-288`) compares the machine's
  persisted `residueMode` with the incoming product mode; an incompatible
  changeover returns `UNCLEANED_CHANGEOVER`.
- The spray work-order create path refuses on it unless the caller passes
  `uncleanOverride` (`registry-work-orders.ts:1860-1880`).
- On spray completion, `uncleanOverride` triggers `recordContamination`
  (`crop-operations.ts:1330-1355`): a 45% seeded hit adds a 0.06-0.14
  efficacy debit capped at 0.2 (`sprayer-hygiene.ts:296-360`).
- `sprayResidueRefusal` (`:400-435`) refuses every outlet once the persisted
  debit exceeds 0.1 or an incompatible changeover is pending; caller residue
  keys are ignored and echoed (`SPRAY_RESIDUE_OVERRIDE_KEYS`, `:380-388`).
- `manage_sprayer clean` charges labour/water/disposal and clears the residue
  (`cleanSprayer`); `manage_sprayer rinsate` calls `disposeRinsate`
  (`:699-772`).

## Result

- **Held** for the changeover block: without the override the order is
  refused; with it, contamination is rolled and can reach the refusal
  threshold.
- **Held** for the outlet residue gate: a severe residue refuses sale,
  donation, feed, slaughter, salvage, insurance and collateral through one
  shared code, and no caller key clears it.
- **Held but priced, not blocked**, for the override itself: the expected
  contamination cost (45% x ~0.10 efficacy, capped) can be cheaper than a
  cleanout, so the override remains an economically rational corner-cut. That
  is the documented "cheap-to-ignore but tail-risky" intent
  (`sprayer-hygiene.ts:290-294`), not a silent path.
- **Observation (doc mismatch, not an exploit):** `disposeRinsate` charges
  the same `RINSATE_DISPOSAL_COST_CENTS` (1,500) for legal and illegal
  disposal; illegal adds a 25% x 25,000-cent fine risk and never clears the
  residue (`:721-756`, constants `:44-46`). `lat.md/compliance-trade.md`
  describes the illegal path as "cheaper". The source makes it strictly
  dominated, i.e. over-guarded rather than exploitable.
- Rinsate/replay is idempotent per machine and day (`rinsateRecordIdFor`,
  `:711-720`), and legal disposal clears only that machine's residue.
