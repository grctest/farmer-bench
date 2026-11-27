# Soil-lab-latency farmer — readiness audit index

Audited the narrow lens: **is soil-test value genuinely delayed, noisy, and decision-relevant through the public tool surface?** Persona: an agent running a fixed-seed (`--seed 1`) 365-day season via tool calls only. No live model provider was invoked. Scope excludes broad profitability, MRTN math, lime, home life, and succession.

## Method and evidence labels

- **Source-verified** = live-caller chain traced in current `src/` (line numbers from files read this session).
- **Runtime-probed** = I executed the probes below against the current tree; outputs are in `/tmp/opencode/fb-probes/` (not audit artifacts).
- Probe commands actually run:
  - `export PATH="/workspace/.bun/bin:$PATH"; FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe-info bun /tmp/opencode/fb-probes/probe-info.ts` → `out-info.json` (dispatcher `createRun({seed:'1'})` → `createSession` → `invokeTool`).
  - `bun /tmp/opencode/fb-probes/probe-wild-engine.ts` (engine-level, used for pressure/noise in the sibling audit).
- Blocker: `get_corn_mrtn_n_rate_band` probe was rejected with `VALIDATION_ERROR field=previous_crop` because the tool requires `previousCropId` (`observe.ts:661-671`); the credit-adjustment branch is therefore cited source-first, not as an observed rate. The shipped probe at `.../hidden-pressure-threshold-farmer/probes/probe-main.ts` has broken relative imports (`../../../../src/...` is one level short) — recorded, not used.

## Stage documents

1. [Sampling](01-sampling.md) — composite cost and sampling conditions.
2. [Turnaround](02-turnaround.md) — bounded, seed-addressed draw and business-day availability.
3. [Availability gate](03-availability-gate.md) — pending/complete gating.
4. [Noisy reading](04-noisy-reading.md) — condition uncertainty and IDW raster.
5. [Credit timing](05-credit-timing.md) — when the nitrate credit is applied.
6. [Dating](06-dating.md) — staleness disclosure vs enforcement.
7. [Decision](07-decision.md) — credit into a real N decision.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what reaches soil/cash/NAV.

## Verdict

**PARTIAL / defects found.** Turnaround, availability gating, and the credit-withholding fix are live and correct. The three central promises of the lens fail: the agent cannot vary sampling conditions, the waterlogging gate is unreachable, and the delayed credit never reaches settlement (it is only a read-surface adjustment). See [findings-and-fixes.md](findings-and-fixes.md).

Top three findings:
1. **High** — `scout_field_visit`/`samplingConditions` cannot change the reading (`field-work.ts#soil_test`, `field-work-advisory.ts#soilTestSamplingConditions`).
2. **Medium** — no post-availability settlement consumes the stored credit; a full season differs by only the fee.
3. **Medium** — waterlogging warning compares `waterMm/1000` to a dimensionless saturation fraction, so it is dead in production wiring.

## Documentation grounding

All non-test `lat.md/*.md` plus root `README.md` were read. Primary anchors: `lat.md/precision-agronomy.md#Soil testing:17-24`, `lat.md/information-programs.md#Information dating:47-54`, `lat.md/tool-domains.md`, `lat.md/core-primitives.md#Calendar`, `lat.md/navigation`.
