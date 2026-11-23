# Stage 8 — Settlement and evidence

The final question is whether a fixed-seed 365-day year shows the age/condition value actually landing in cash, receivables, NAV or buyer standing. The one probe that could be run completed the default no-op dispatcher loop for seed 1 and posted no machine action, so it proves clock/dispatcher plumbing only. The committed reference year is profitable on all three seeds but never calls a machine sale, and no driver or scenario exercises the age-aware auction, so the persona's value flow has no end-to-end evidence.

## What works

- The single attempted probe ran: `/workspace/farmer-bench/node_modules/.bin/bun src/farmbench/cli.ts run --seed 1` logged `run started`/`run completed` (`noop_loop`) and returned `steps: 1460`, `finalHash: 8a648f99018c343e6ab8d724fc7160ac3ce2d0e468c09694dd3a4baca67fa4a2`, `navCents: 19359296`. This confirms 4×365 tick plumbing and a runnable dispatcher on this mount; the anticipated `EIO reading .../core/rng.ts` did not occur in this attempt. [[lat.md/simulation#Phase clock]] [[lat.md/cli-and-operations#Command surface]]
- The committed artifact `docs/reference/scripted-year-baseline.json:16-43` records `outcome: completed` and `profitable: true` on seeds 1/2/3 (profitCents 240,167 / 1,400,425 / 1,761,889; seed-1 opening NAV 21,134,000 → terminal 21,374,167) with one harvested crop lot on each seed. [[lat.md/validity-evidence#Baselines]]
- The scripted driver does call `repair_machine` for grounded/broken machines (`src/farmbench/runner/scripted.ts:231-240,274-281`), so repair cash postings can occur inside a reference year even though no sale does.
- Settlement primitives are real: `applyEffects` ledger postings in both sale tools (`registry/machinery.ts:550-559`; `machinery-auction.ts:237-246`), `collectRawSums` machinery bucket (`src/farmbench/engine/scoring.ts:339-342`) and `scoreFarmRun` profit (`:596-631`). [[lat.md/scoring#NAV and outcomes]] [[lat.md/finance#Ledger]]

## What is broken or missing for an AI agent

- **The probe did not exercise the strategy.** `farmbench run --seed 1` defaults to the `noop_loop` driver (`README.md:5`), which advances the clock but performs no tool calls; its `navCents` is not evidence of machine value flow. No second probe was attempted, per the single-probe brief, so no runtime observation of `buy_machine` → `repair_machine` → `settle_machine_auction` exists.
- **No committed driver sells an age-aware machine.** `cash_out` calls `sell_machine` only (`src/farmbench/runner/lifecycle-drivers.ts:985-997`), which ignores `machineAgeYears`; `settle_machine_auction` appears only in unit tests (`tests/unit/engine/machinery-configuration-uptime.test.ts:832-863`). The artifact's `harvestedCropLots:1` and lack of machine-sale fields mean the profitable seed-1 result cannot be attributed to repair/resale.
- **Stale evidence prose.** `lat.md/validity-evidence.md:11` still says the script "is profitable on one of the three seeds", but the committed artifact marks all three `profitable:true`; `lat.md/agent-readiness.md:15,27,43` and the sibling heavy-rain audit's negative profit numbers are pre-regeneration snapshots. Trust the artifact, not the prose. [[lat.md/validity-evidence#Baselines]]
- Validity gates check reproducibility, not that a machine strategy beats a benchmark: `scripts/check-reference-year.ts` verifies opening/terminal NAVs, profit and lot counts (per `lat.md/validity-evidence.md:11`), and `src/farmbench/validity/calibration.ts` has no machine-resale band in `B2_CALIBRATION_DOMAINS`/`D2_CALIBRATION_DOMAINS` (domains enumerated in `lat.md/validity#Calibration and performance`; no machine valuation helper appears in their callers). `src/farmbench/engine/validity.ts` does not exist.

## How to fix

- Add a `machine_age_resale` lifecycle driver/scenario that runs `--seed 1`: buy used (2000 h), log hours through a work order, `repair_machine`, then `list_machine_auction` + `settle_machine_auction`, publishing cash proceeds, machinery NAV bucket and buyer standing; regenerate the reference artifact with those fields.
- Add a fixed-seed counterfactual (high-hour vs low-hour, repaired vs unrepaired) asserting lower hammer price with age, higher machinery bucket after repair, and a reconciled `profitCents` under `assertNavBreakdownReconciles` (`scoring.ts:700-710`).
- Update `lat.md/validity-evidence.md:11` and the stale cross-persona profit claims to match `docs/reference/scripted-year-baseline.json`, and add a machine-resale calibration band under [[lat.md/validity#Calibration and performance]] once the driver exists.
- Once the filesystem is stable for deeper probes, rerun `createRun → createSession → invokeTool` on `--seed 1` to confirm the observed tool result codes and ledger balances rather than relying on source traces alone.

## Evidence

Probe (actual, one attempt): `bun src/farmbench/cli.ts run --seed 1` → `steps 1460`, `navCents 19359296`, `finalHash 8a648f99018…`. Artifact: `docs/reference/scripted-year-baseline.json:16-43`. Source: `README.md:5`; `scripted.ts:231-281`; `lifecycle-drivers.ts:985-997`; `machinery-auction.ts:157-246`; `scoring.ts:339-342,596-631,700-710`; `lat.md/validity-evidence.md:11`. No fabricated probe result; the only observed runtime outcome is the noop run above. [[lat.md/validity#Publication gates]]
