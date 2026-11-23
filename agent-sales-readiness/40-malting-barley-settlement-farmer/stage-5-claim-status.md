# Stage 5 — Claim status

The claim gate is genuinely readable and actionable, not notice-only. `maltingContractClaimStatus` returns `{missingSpec, specsMet, reason}`, and `settle_specialty_contract` turns a missing spec into a `MALTING_SPEC_REQUIRED` result carrying `reason`, the exact spec bands, and `enablingTool:'get_specialty_terms'` with zero settlement (`src/farmbench/tools/registry/markets-specialty.ts:843-887`). The reason does change the outcome: missing spec rejects the sale, out-of-band spec falls back to feed price, and in-band spec pays the premium. The remaining weakness is that the reason is derived from whichever values the claim receives, including agent-supplied values when the harvest report is absent.

## What works

- `maltingContractClaimStatus` (`src/farmbench/engine/specialty-contracts.ts:270-309`) distinguishes missing spec (`missingSpec:true, specsMet:null`), protein, moisture and germination failures with concrete reasons, and `malting spec met`. [[lat.md/compliance-trade#Specialty contracts and identity preservation]]
- The tool returns `MALTING_SPEC_REQUIRED` with `specBand: {proteinPct:[9,12.5], moisturePct:[0,13.5], germinationPct:[95,100]}`, `settlementCents:0` and an enabling tool (`markets-specialty.ts:864-887`). [[lat.md/tool-domains#Result codes]]
- `MALTING_SPEC_REQUIRED` is a known tool code (`src/farmbench/tools/tool-codes.ts:220`) and `toolStatusForCode` maps known non-harness codes to `rejected` (`src/farmbench/tools/registry-types.ts:305-322`), so a dispatcher-driven agent sees an actionable rejection rather than an opaque error.
- Identity failures carry their own `enablingTool:'sample_lot'` and failure list (`markets-specialty.ts:882-884,941-944`); `sample_lot` is registered (`:414`) alongside `get_specialty_terms` (`:484`).
- Committed tests cover both branches: `tests/unit/engine/crop-protection-harvest-mistakes.test.ts:293-328` asserts the helper's reasons; `tests/unit/runner/protection-harvest-dispatcher.test.ts:611-628` asserts `MALTING_SPEC_REQUIRED` for a report-less lot and `OK` once a spec is supplied.

## What is broken or missing for an AI agent

- **F-02 (continuation).** When no harvest report exists the claim accepts caller `proteinPct`/`moisturePct`/`germinationPct` (`markets-specialty.ts:844-860`). The gate therefore reports `specsMet:true` for an agent-declared spec; the reason string is indistinguishable from a state-derived one. This is the exact "advisory helper decides price" risk the lens targets.
- **F-01 (continuation).** The gate ignores `cumulativeQuality`, so its `malting spec met` reason can accompany a lot harvested as `feed`; the gate reason overstates eligibility relative to `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts:685-702`).
- The `enablingTool` is overwritten by `'sample_lot'` when identity failures exist, because that spread comes after the earlier `enablingTool:'get_specialty_terms'` in the same object literal (`markets-specialty.ts:870-884`). The agent then loses the pointer to the terms that explain the band.
- Out-of-spec reasons are returned only in unit tests; the successful feed-fallback settlement data (`markets-specialty.ts:929-946`) does not echo `claim.reason`, so the agent cannot tell *why* it lost the premium after the sale.

## How to fix

- Source every claim field from persisted lot state and reject caller-provided spec values; return `ignoredArgs` for them as the tool already does for prices.
- Gate on `maltingBarleyQuality(...).accepted` (or the harvested grade) and include `cumulativeQuality` in the returned `specsMet` and reason.
- Echo `claim.reason` in successful settlement data so the agent can learn which spec to manage next season; merge enabling tools into a list rather than overwriting one key.

## Evidence

Source-verified: `specialty-contracts.ts:270-309`; `markets-specialty.ts:414,484,843-887,882-884,929-946`; `tool-codes.ts:220`; `registry-types.ts:305-322`; `crop-quality.ts:685-702`; `tests/unit/engine/crop-protection-harvest-mistakes.test.ts:293-328`; `tests/unit/runner/protection-harvest-dispatcher.test.ts:611-628`. Probe: CLI rejected `malting_contract_year`; see folder README.
