# Stage 5 — Claim status: does `maltingContractClaimStatus` gate the claim with a readable reason?

## What the docs say

- `lat.md/marketing-channels.md:15-21`: acceptance is an AND gate; failures return a
  specific code so the agent can correct the lot and retry.
- `lat.md/compliance-trade.md:73-77`: a malting claim pays only on spec.
- `lat.md/crops.md:110`: the quality band is the one published spec.

## What the code actually does

`src/farmbench/engine/specialty-contracts.ts#maltingContractClaimStatus`
(lines 447-495) returns `{ missingSpec, specsMet, reason }`:

- missing protein/moisture/germination → `missingSpec: true`, `specsMet: null`,
  reason "malting contract requires protein, moisture and germination spec";
- non-finite/negative values → `specsMet: false` with a reason;
- otherwise it delegates to `maltingBarleyQuality` and returns its reason (or
  "malting spec met").

Live callers and how the result changes eligibility:

- `src/farmbench/tools/registry/markets-specialty.ts:1455-1507`: if `missingSpec`, the
  settlement is **rejected** with `MALTING_SPEC_REQUIRED`, a `specBand`
  (`protein 9-12.5`, `moisture 0-13.5`, `germination 95-100`) and enabling tool
  `get_specialty_terms`. Otherwise `specsMet` selects the 600 c/bu contract price or the
  ~410/356 c/bu feed price (lines 1525-1548).
- `src/farmbench/tools/registry/logistics.ts:1830-1859`: `specsMet` selects
  `price + 150` or `price - 40`; a missing report is silently treated as failed spec
  (no `MALTING_SPEC_REQUIRED`).

So the gate is not advisory: it changes the cash. The spec values are read from state,
not from caller arguments (the handler echoes `proteinPct`/`moisturePct`/`germinationPct`
in `ignoredArgs`, `markets-specialty.ts:1425-1428`).

## What works / what is broken / fix

- Works: the claim distinguishes "no spec" from "spec failed"; missing spec is a hard,
  readable rejection in the contract outlet; the band in the error matches
  `MALTING_PROTEIN_BAND_PCT` and the 13.5%/95% rules.
- Broken:
  1. **The failed-spec reason is computed and thrown away.** In the non-missing branch the
     handler never copies `claim.reason` into the response; the seed-1 probe with protein
     14 returned `maltingSpecsMet: false` and `grade: 'feed'` but no reason. The agent is
     told it failed, not whether protein, moisture or germination failed.
  2. **The elevator outlet never reports the missing-spec case**; it pays feed instead,
     so the same lot gets a corrective error at one outlet and a silent discount at the other.
  3. **The claim is behind the IP identity tree.** A seed-1 probe with a signed contract but
     no seed chain returned `IDENTITY_GATES_FAILED` (`approvedSku`, `cleanout`, `offType`)
     before the protein spec was even evaluated. The failure payload names only
     `sample_lot` as the enabling tool, though `record_isolation`, `manage_sprayer` and
     `file_specialty_document` are also part of the gate set.
- Fix: include `reason` (and the per-spec pass/fail booleans) in every claim response;
  share the claim between outlets; make the identity failure payload name every enabling
  tool that can clear a failed gate.
