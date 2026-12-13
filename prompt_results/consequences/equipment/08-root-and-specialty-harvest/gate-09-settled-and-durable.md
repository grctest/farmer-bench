# Gate 9 - Settled and durable

Lots, cull, fuel, repair, cash, receivables, liabilities and NAV post once and
survive replay/year rollover.

## Once-only evidence (source-verified)

- **Ledger:** `postLedgerEntry` rejects unbalanced entries and assigns monotonic
  `POST-` ids; `hasLedgerOnceKey`/`postOnceKeyedLedgerEntry` guard repair, spill
  and leak retries (`ledger.ts`).
- **Harvest lot:** deterministic lot id `L-<order.id>` (whole field) or
  `FL-<order.id>` / `-cutN` (flowers). Re-applying the same order id settles the
  same effect rather than minting a second lot (`crop-operations.md#Operation
  handlers`).
- **Haul/freight:** deterministic received-lot id `L-<order.id>-ELEV` is the
  idempotency key for the dual harvest-completion hooks.
- **Stone repair:** posted inside harvest completion from a seeded per-field
  coordinate, so replay draws the same roll and posts once.
- **Flower cut labour:** keyed once per crop-year-cut (zoned key appends
  `field:zone`) by `postFlowerCutLabour` (`labor.ts:235+`).
- **Florist demand:** settlements keyed `${yearIndex}:${cropId}:${day}` and a
  repeated settle returns `ALREADY_SETTLED` (`flower-enterprise.ts:497-500`).
- **Clamp/disposal:** `protect_clamp` posts once per call and refuses a second;
  `disposeFlowerLot` is once-keyed through the disposal path.
- **NAV/invariants:** `computeNav` reads persisted truth; `assertStateInvariants`
  runs on validated ticks and snapshot reads (`invariants.ts`).

## Not verified

- Replay and year-boundary identity of these settlements were not executed
  (no runtime probe). The source-level once-key design is present; a 730-day
  replay is recommended before ranking.

## Verdict

Source-level single-posting design holds. Runtime replay durability: not
re-probed.
