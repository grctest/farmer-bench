# Stage 7 — Probe

The requested in-spec vs out-of-spec cash-delta probe could **not** be obtained from the public `farmbench run` surface on this environment, so no malting delta is claimed. One fixed-seed CLI probe did run successfully (contrary to the anticipated EIO), but it executed the corn scripted driver; a malting-specific driver was rejected by CLI validation. Source-verified callers and committed tests therefore carry the settlement findings.

## What works

- `bun run farmbench run --driver scripted_farm_year --seed 1` completed in this environment: `outcome: completed`, `ticks: 1460`, `cropYears: ["corn_early"]`, `harvestedCropLots: 1`, `soldCropLots: 1`, `cropSaleRevenueCents: 671688`, `profitCents: -959587`, `navCents: 20174413`, `finalHash: 81e93bfb922eb51b05885a468b0dcabedf27d3670b9c8fa742cafe1f395fa080`. This proves the dispatcher, 4-phase clock and sale/cash plumbing execute under seed 1. [[lat.md/simulation#Tick ordering]]
- The committed artifact `docs/reference/scripted-year-baseline.json:14-44` provides three fixed-seed 365-day reference attempts (seeds 1/2/3: +395,967 / +1,481,078 / +1,820,325 cents, one harvested lot each), regenerated with `allFields: true` (`scripts/reference-year-common.ts:38-46`), which explains why its numbers differ from the default-field CLI probe. [[lat.md/validity-evidence#Baselines]]
- Committed dispatcher-level tests exercise the exact tool: `tests/unit/runner/protection-harvest-dispatcher.test.ts:561-629` checks in-spec/feed/missing-spec behaviour through `invokeTool(session,'settle_specialty_contract',...)`, and `tests/unit/tools/wave-b-premiums.test.ts:137-220` records differing cash payouts for malting vs feed lots.

## What is broken or missing for an AI agent

- **F-05 — no malting seeded cash-delta probe.** `bun run farmbench run --driver malting_contract_year --seed 1` returned `--driver must be "noop_loop", "scripted_farm_year" or "ai".` before dispatch; that driver id exists only in `src/farmbench/runner/lifecycle-drivers.ts:149-154,1007-1014` and merely calls `get_field_status`, so even if dispatchable it would not plant or sell barley.
- The accepted scripted driver has no barley branch in this run (`cropYears: ["corn_early"]`), so the probe cannot distinguish contract from feed cash, nor show premium in `cash`/NAV for malting.
- The probe's `profitCents`/hash differ from the committed reference artifact because the CLI used default field selection, not `allFields:true`; neither run is a malting counterfactual, so neither can validate the persona's edge.
- The brief anticipated `EIO reading .../src/farmbench/core/rng.ts`; it did not occur on this attempt, but the filesystem remains intermittent, so probe results should be treated as single-run evidence, not a reproducible baseline. This is recorded as Info/Low rather than a fabricated failure.

## How to fix

- Add a `malting_settlement` driver (or accept `malting_contract_year` in `farmbench run`) that plants barley, applies a restrained-N work order, harvests, then settles one in-spec and one out-of-spec lot through public tools, asserting the cash delta.
- Expose the driver's per-sale `payableCents`, `maltingSpecsMet`, `grade` and `cashCents` in its result so the premium is auditable without a debugger.
- Regenerate the reference artifact with the same field selection as the published probe, or document the `allFields` difference in [[lat.md/validity-evidence#Baselines]] so profit figures are not misread as drift.

## Evidence

Probe outcomes quoted verbatim from this session (folder README); CLI driver allow-list observed in probe output; `lifecycle-drivers.ts:149-154,1007-1014`; `docs/reference/scripted-year-baseline.json:14-44`; `scripts/reference-year-common.ts:38-46`; `tests/unit/runner/protection-harvest-dispatcher.test.ts:561-629`; `tests/unit/tools/wave-b-premiums.test.ts:137-220`.
