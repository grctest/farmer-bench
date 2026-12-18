# Stage 8 — Evidence and settlement: what a fixed-seed 365-day year actually shows

**Question.** Does a fixed-seed 365-day year demonstrate the invariants holding, or does it record fractional-kg lots and t/cwt conversions breaking them?

Per the operator brief, no season was run and no dispatcher probe was authorized. This document separates the evidence that exists from the evidence that does not.

## Evidence that exists (committed-artifact)

- `docs/reference/scripted-year-baseline.json` records a `reference-year-baseline` with `days: 365`, `years: 1`, seeds `["1","2","3"]` and attempts that completed with a `finalHash`. Seed 1's attempt is `outcome: "completed"`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `finalHash: "362bcd64..."`. Read strictly: the scripted driver ran a full crop year and every committed phase passed the hub. It says nothing about post-harvest lines, root stores or mass conversions, because the artifact carries no inventory detail at all.
- `docs/reference/consequence-wheat-730d-baseline.json` is a boundary contract for a 730-day wheat run. Its `comparedSlices` include "inventory lots (id, productId, quantity, moisturePct, grade)" and assert no diff except the clock advance across the year boundary. It is evidence that inventory quantities survive a year boundary unchanged on that path; it is not a mass-conversion exercise.
- `src/farmbench/engine/authorized-probe.ts` (`PROBE_DIGEST_VERSION`, `assertProbeAuthorized`) gates dispatcher probe recording on explicit operator authorization. `lat.md/finance.md` line 91 states no probe has been run. There is therefore no committed dispatcher-level probe of a `--seed 1` agent season.

## Evidence that does not exist

- No committed artifact exercising `process_harvest_lot` on a `cwt`/`t` lot, a root-store placement, a partial mass sale, or a fractional-lot sale attempt.
- No runtime probe was run for this audit, so the claims in H2, M3, M4 and M7 are source-verified call chains, not recorded outputs.

## What the static trace says a fixed-seed year would show

The invariant will **hold** in the sense of never throwing on the continuous-mass paths, because the hub exempts mass/volume quantities (`src/farmbench/engine/state/invariants.ts` 1514-1521, 1641-1645). It will not hold in the prompt's sense of "every inventory quantity is a non-negative safe integer":

- `process_harvest_lot` stores fractional `keptUnits` for `cwt`/`t`/`tonne`/`short_ton` (`postharvest.ts` 605, 647, 667).
- `process_value_added_batch` stores three-decimal kg output (`value-added-processing.ts` 1011, 1117).
- `consumeInventoryQuantity` leaves fractional remainders and dust (`storage-logistics.ts` 890-915).
- Root-store Night shrink rounds to zero for `t`/`short_ton` (`drying.ts` 754; `storage-logistics.ts` 1289-1310).
- A subsequent sale of a fractional `cwt`/`t` lot is refused by `assertSaleAmounts` (`markets.ts` 990, 1155): `sell_spot`/`sell_direct` report `INVALID_SALE`, and `trade_with_neighbour` rejects a fractional quantity with `VALIDATION_ERROR` (`community.ts` 915-922). No outlet accepts it, so the fraction is stranded.

## Fix / next probe

Once the operator authorizes compute, record one dispatcher probe at `--seed 1` that:

1. Buys or harvests a `cwt` (potato) and a `t` (sugar beet) lot.
2. Builds a post-harvest line and processes each lot.
3. Attempts `sell_spot` on the graded lot and records the envelope (expected today: `INVALID_SALE`), then attempts the same fraction through `trade_with_neighbour` (expected today: `VALIDATION_ERROR`).
4. Places a `t` lot in a root store, advances 30 nights and records the lot quantity (expected today: unchanged).

That probe would convert H2 and M3 from source-verified to runtime-probed.
