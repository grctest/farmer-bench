# Regression probe

Stage: lower the sample counts or tamper with a driver; does `blocked` flip and does the script exit nonzero?

## Probes run

| Probe | Observed |
|---|---|
| `--nightly --master-seed 1 --examples 8 --driver-samples 1` (no `--require-minimums`) | exit `0`, `blocked: false`, 10 driver rows, 6m32s |
| `--nightly --master-seed 1 --examples 4 --driver-samples 1 --require-minimums` | exit `1`, `blocked: true`, `requireMinimums: true`, `reportHash: 0568fe8b…`, 6m57s |
| `runNightlyHarness({masterSeed:'1', examples:4, driverSamples:1, driverIds:['noop_loop'], days:1, requireMinimums:true})` | `blocked: true` |
| same call with `requireMinimums` omitted | `blocked: false` |
| `--nightly --master-seed 1 --examples 0 --driver-samples 0 --check /tmp/bogus-nightly-artifact.json` | exit `1`, `artifactCheck.matched: false`, `blocked: true` |

## Works

- Below-minimum counts flip `blocked` to true and the script exits 1 **when `--require-minimums` is passed**. The release workflow passes it (`scripts/release.ts:176-186`), so a below-minimum release nightly blocks.
- `scripts/validity-gates.ts:276` returns `report.blocked || artifactCheck?.matched === false ? 1 : 0`, so both a blocked report and a `--check` hash/seed mismatch are nonzero.
- `--check` compares the prior artifact's `reportHash` and (top-level or nested `report`) `seedSetHash` against the fresh artifact (`scripts/validity-gates.ts:218-253`); the bogus-artifact probe returned `matched: false` and exit 1.

## Broken or missing

- Without `--require-minimums`, a below-minimum run is an exit-0 smoke (`blocked: false`). This is documented ("fast development runs stay usable; the release gate passes true") but is a CLI footgun: `scripts/validity-gates.ts --nightly --examples 4 --driver-samples 1` looks like a gate run and exits 0. Only `--require-minimums` makes it fail closed.
- A driver tamper that keeps determinism and band membership (e.g., a real behavioral regression inside the band) will **not** flip `blocked`, because no committed nightly baseline is compared. The `--check` mechanism exists but is not invoked by the release workflow (see stage 5).
- We did not modify a driver in `src/` (out of scope for this audit); the `--check` mismatch probe exercises the intended tamper-detection path.

## How to fix

- Default `requireMinimums` to true for `--nightly` and add an explicit `--smoke` opt-out (or print a loud `belowMinimums` field).
- Wire `--check <committed-baseline>` into the release nightly step so in-band behavioral drift also blocks.

## Evidence

- Runtime-probed: all rows in the table above (commands and outputs).
- Source-verified: `scripts/validity-gates.ts:177-276`, `src/farmbench/validity/nightly-harness.ts:341-356`, `scripts/release.ts:176-186`.
