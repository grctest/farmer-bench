# Verification - spoil-and-relabel farmer

## Method

- Read the prompt fully, then the non-test `lat.md` graph and root `README.md`, focusing on
  `crop-operations.md#Hauling and storage`, `crops.md#Crop quality and rotation memory`,
  `flowers.md#Quality, storage, and postharvest`, `marketing-channels.md#Unit-aware crop
  sale routing` and `scoring.md#NAV and outcomes`.
- Source-first read of the named authorities in `src/farmbench/engine`: `crop-quality.ts`,
  `storage-logistics.ts`, `drying.ts`, `flower-quality.ts`, `flower-contract.ts`,
  `market-sale-paths.ts`, `scoring.ts`, plus the Night callers `agronomy.ts`,
  `market-system.ts` and `infrastructure-assets.ts`.
- Two bounded runtime probes with Bun 1.4.5, seed 1, no provider and no test suite:
  - `/tmp/opencode/probe-spoil.ts` - pure/engine-function assertions across wet holding,
    mixing, shrink, silo heating, mycotoxin, effective grade, stored quality, flower
    grading/decay, sale pricing and NAV;
  - `/tmp/opencode/debug-wet-night.ts` - a real four-phase Night tick with a synthetic wet
    corn lot in the opening bin.

## Commands

```sh
cd /workspace/farmer-bench
bun /tmp/opencode/probe-spoil.ts
bun /tmp/opencode/debug-wet-night.ts
```

## Observed

- probe-spoil: 57/57 assertions passed.
- Real Night tick on a 1,000 bu / 24% moisture / 20 h / 28 C corn lot:
  `quantity 968, value 484000, hours 44, grade feed`, notices `WET_HOLDING_LIMIT` and
  `SILO_HEATING`; cash moved through the balanced Night postings.
- S-1 reproduced: a lot recorded at 5 C still triggered `STORAGE_HEATING_CONTAGION` and
  added +6 wet hours to a clean mate, while the shared gate at 5 C is false.

## Not re-probed

- No `bun test`, coverage, golden or benchmark run (forbidden by the brief).
- No live model provider.
- No full 365-day scored run; the Night probe is one day, which is enough to observe the
  decay and charge.
- Contract-style flower sales through the tool layer were priced at the settlement-function
  level, not driven end-to-end through a florist demand day.
