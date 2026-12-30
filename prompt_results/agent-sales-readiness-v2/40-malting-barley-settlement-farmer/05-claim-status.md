# Claim status

## Scope

Does `maltingContractClaimStatus` gate the claim with a reason the agent can read?

## What works

- `maltingContractClaimStatus` (`src/farmbench/engine/specialty-contracts.ts:470`) returns `{ missingSpec, specsMet, reason }`, delegating to `maltingBarleyQuality`. It rejects a claim with any of protein/moisture/germination missing (`missingSpec: true`) and returns a human-readable reason for each failed condition (probe `HELPER_CLAIM`).
- Live callers: the contract branch (`markets-specialty.ts:1613`) and the elevator branch (`logistics.ts:1963`).
- The contract branch returns `MALTING_SPEC_REQUIRED` (`settlementCents: 0`) when the harvest report has no protein, including the spec band and `enablingTool: get_specialty_terms` (probe `MISSING_SPEC`).
- `claim.specsMet` also combines with `lot.grade === 'malting'`, cumulative quality >= 0.75 and the identity gates before `maltingBarleySettlementCents` pays the contract price (`markets-specialty.ts:1636-1639`).
- A signed contract with missing paperwork fails with `MISSING_DOCUMENT` and the exact missing list plus `enablingTool: file_specialty_document` (probe `MISSING_DOC`).

## What is broken or missing

- **The reason is not published on an out-of-spec settlement.** When the claim is valid but fails the band, the response has `maltingSpecsMet: false` and `grade: "feed"` but no `reason` (probe `SETTLE_OUT_OF_SPEC`); the agent must re-derive protein/moisture/germination from the harvest report to learn which condition failed.
- **The claim gate is not a single gate.** `sample_lot` (`markets-specialty.ts:632-704`) derives identity gates that do not include protein, moisture or germination, and the generic IP branch (`:1512-1567`) pays the 150 c/bu programme premium as soon as those identity gates pass. So a lot can be sampled as `malting_barley`, fail the spec, and still be paid the premium with no claim status call. Probe `sampleBypass` (546,000c on a feed-grade 92%-germination lot).
- **No public read tool returns claim status before settling.** `maltingContractClaimStatus` is an engine helper with no registered read tool. `get_malting_n_guidance` is the only pre-sale advice and it rejects its own arguments (see [01-orientation.md](01-orientation.md)).
- **The guidance omits the germination threshold.** `get_specialty_terms` mentions "germination at or above 95%" in prose, but `get_malting_n_guidance` returns `germinationPct: 92` (or `null`) without a pass/fail flag or the 95% target (probe `N_GUIDANCE_NOARGS`).
- The 240-day delivery window and required documents are visible only after signing through `namedDeadlines`; there is no contract-status read tool.

## Evidence

- Source: `src/farmbench/engine/specialty-contracts.ts#maltingContractClaimStatus` (line 470), `#maltingBarleyQuality` (line 2114); `src/farmbench/tools/registry/markets-specialty.ts` lines 1253-1331, 1565-1665; `src/farmbench/tools/registry/logistics.ts` lines 1960-1980.
- Probe (seed 1): `helpers`, `missingSpec`, `missingDoc`, `settle`, `sampleBypass` in [probes/malting-probe.ts](probes/malting-probe.ts).

## Status

- Evidence class: `source-verified` and `runtime-probed`
- Outcome: **gates on the contract path, leaks on the identity path, and the reason only reaches the agent when the spec is missing rather than when it fails**.
