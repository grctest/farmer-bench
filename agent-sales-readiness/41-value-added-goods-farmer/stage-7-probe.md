# Stage 7 — Probe

A fixed-seed dispatcher probe was attempted as specified. Contrary to the brief's expected EIO failure, `./node_modules/.bin/bun` works in this environment: both a no-op `farmbench run --seed 1` and an in-memory value-added dispatcher probe completed and produced real, reproducible numbers. The measurements below are observed, not inferred. The raw milk lot and the spoiled flag were staged in state for the probe, so it proves tool reachability and settlement mechanics for seed 1; it is not a 365-day value-added playthrough.

## What works

- Environment check, real result: `./node_modules/.bin/bun run farmbench run --seed 1` logged `run started`/`run completed`, `steps: 1460`, `navCents: 19359456`, `finalHash: 5dc7f5962cfb99e5da02c3cadff84f82f324cda3d00d85fdd4b2bdcbf7665c62`. This confirms the 1460-tick 4-phase clock and that `bun` can load `src/**` here ([[lat.md/simulation#Phase clock]]).
- Value-added probe, real result (in-memory `createRun({seed:'1'})` → `createSession` → `invokeTool`, no files written, no provider):
  - session opening cash **10,000,000c**.
  - `build_processing_line {kind:'cheese'}` → `OK`, id `VAL-cheese-0-1-1`, cost **9,000,000c**.
  - staged raw lot `probe-milk` (`productId:'milk'`, `quantity:100`, `unit:'kg'`, `valueCents:42,000`); `process_value_added_batch {lineId, lotId}` → `OK`, cost 42,750c, minted 11 kg `processed_cheese` lot worth 93,500c (grade `artisan`).
  - `get_value_added_status` → `salePriceCentsPerKg: 8500`, `expectedRevenueCents: 93500`, `shelfLifeDays: 60`, `spoiled:false`.
  - `sell_product {product:'processed_cheese', quantity:5, priceCents:1, priceCentsPerKg:1}` → `OK`, `priceCentsPerKg:8500`, `revenueCents:42500`, `ignoredArgs:['priceCents','priceCentsPerKg']`.
  - cash **957,250c → 999,750c** (+42,500c); lot quantity 11→6, value 93,500c→51,000c.
  - staged `batch.spoiled = true`; `sell_product {product:'processed_cheese', quantity:5}` → **`EXPIRED_PRODUCT`**, cash unchanged at 999,750c.
- Probe construction matches the public surface traced in stages 2–6; the only staged elements are the raw milk lot (normally from `manage_livestock collect` with a parlor) and the spoiled flag (normally from `advanceProcessingNight` via `runNightDomainPasses`, `src/farmbench/engine/labor-system.ts:548`). Both production chains are source-verified separately.

## What is broken or missing for an AI agent

- **F-10 — probe availability is environment-dependent (Info).** The brief records that `bun` fails with `EIO reading .../src/farmbench/core/rng.ts` on the shared 9p mount and that only a single attempt should be made. Here the probe succeeded, so unreproducibility cannot be claimed; evaluators on a flakier mount may still see EIO. No runtime result in this folder should be treated as a cross-environment guarantee.
- The probe is a single-day, state-staged exercise: it does not prove that an agent can obtain the raw kg lot through public tools alone over a season (the committed test also stages the herd/parlor, `tests/unit/tools/wave-a-value-added.test.ts:19-68`), nor that nightly spoilage fires on a real 60-day hold through `invokeTool`.
- Bankruptcy/balance edge cases were not probed: the sale succeeded well within the opening balance; a line purchase plus a failed sale was not stress-tested.

## How to fix

1. Keep the committed regression suite (`tests/unit/tools/wave-a-value-added.test.ts`) as the portable proof; add a CI job that runs it with `--seed 1` so runtime availability is recorded by the harness rather than by an auditor's shell.
2. Add a seeded integration test that reaches the raw lot with `buy_livestock` + `buy_machine` + `manage_livestock collect`, then runs processing, an in-date sale, 60 `end_day`s and an expired sale — replacing the staged state with a true tool-only playthrough.
3. When probing on a flaky mount, retry the read/probe a few times and record EIO verbatim (as the brief instructs) rather than inferring a mechanic is broken from a transport failure.

## Evidence

Observed command output this session (verbatim figures above); `./node_modules/.bin/bun run farmbench run --seed 1` → `steps:1460`, `navCents:19359456`; in-memory `createRun`/`createSession`/`invokeTool` probe → build/process/status/sale/expiry results as listed. Source anchors for interpretation: `src/farmbench/tools/registry/value-added-processing.ts:20-96`, `src/farmbench/tools/registry/markets.ts:95-151,1048-1077`, `src/farmbench/engine/labor-system.ts:548`, `src/farmbench/engine/markets.ts:419,445-484`. No live model provider invoked. Probe availability caveat is itself F-10.
