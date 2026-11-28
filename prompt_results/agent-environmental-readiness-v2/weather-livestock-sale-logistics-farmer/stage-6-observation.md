# Stage 6 — Observation (weather–livestock sale logistics)

## Intent

`lat.md/tool-domains.md` intends pickup risk and discount signals to surface before the sale is committed, with one consistent state across tools.

## Verified implementation

- Forward `processorPickupRisk` is published (`foundation.ts:243-262,534`). `source-verified`.
- The `buildObservation` type declares `processorPickupRisk` (`observe.ts:931`). `source-verified`.

## Verdict

**Partial — one MEDIUM finding (F1).** `get_herd_status` duplicates three derivations with formulas that disagree with `buildObservation`:

- `dumpShare` binary at `foundation.ts:518-521` vs graded `tankDumpShare` at `observe-views.ts:2241`.
- `predationRiskBand` from event counts at `foundation.ts:525-530` vs `nightlyRiskPct` at `observe-views.ts:2249-2254`.
- `droughtForageFactor` from regime only at `foundation.ts:531-533` vs `droughtActiveForState` at `observe-views.ts:2260`.

An agent calling different read tools gets contradictory cold-chain/predation/drought state. `source-verified`.

## Fix

Make `foundation.ts` project through the `observe-views.ts` helpers rather than duplicating derivations (one authority per field).
