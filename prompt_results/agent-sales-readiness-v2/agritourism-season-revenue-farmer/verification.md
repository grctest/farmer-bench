# Verification - agritourism-season-revenue-farmer

## Fixed evidence setup

- Seed: `1` (fixed seed of record). No run was made under the source-only batch rules.
- Ruleset: current working tree at `/workspace/farmer-bench`.
- Horizon for the intended probe: 365 days.
- Runtime statements are "not re-probed"; no runtime ledger delta is claimed.

## What was verified (source-verified)

- Offering catalogue and caps:
  `src/farmbench/engine/diversified-enterprises.ts:35-76, :258-266`.
- Host action, gates and postings: `diversified-enterprises.ts:501-636`.
- Tool surface: `src/farmbench/tools/registry/diversification.ts:150-190, :421-560`.
- Non-crop policy encoding/decoding and activity:
  `src/farmbench/engine/non-crop-insurance.ts:166-195, :415-496, :735-812`.
- Agritourism cover gate: `src/farmbench/engine/programs.ts:1094-1126`.
- Standing curve and default: `src/farmbench/engine/community.ts:86, :142-144, :362-372`.
- Owner-hour conflict and callers: `src/farmbench/engine/ancillary-income.ts:87-94`;
  `src/farmbench/engine/custom-job-market.ts:381`;
  `src/farmbench/tools/registry/finance.ts:2779`.

## What could not be verified

- Any cash, NAV or standing delta over a 365-day run: dispatcher probes are forbidden in
  this batch.
- Whether a prior-year re-enrolment actually keeps a policy active at runtime: concluded
  from the arguments of `policyActive` (no year context), not executed.
- Second-seed direction stability: the source logic is seed-independent, but no run was
  made.

## Commands/queries used

- `read` of the source files and line ranges above.
- Content searches over `src/farmbench` for
  `AGRITOURISM_OFFERINGS|hostAgritourism|agritourism`,
  `encodeNonCropPolicy|decodeNonCropPolicy`, `ownerHourConflict`,
  `nonCropCoverageForAgritourism`, `MAX_AGRITOURISM_*`,
  `COMMUNITY_DEFAULT_STANDING|communityStandingMultiplier`, `neighbours[0]`.
- `read` of `lat.md/enterprise-economics.md`, `lat.md/finance.md`,
  `lat.md/community-welfare.md` (relevant sections) and the project `README.md`.

## Evidence-class summary

- source-verified: 4 findings (F66-01 .. F66-04).
- committed-artifact: none.
- runtime-probed: none.
- historical: none.

## Environment limitations

- The `lat` CLI/MCP is rooted at the session working directory and did not resolve
  FarmerBench sections; the FarmerBench `lat.md` files were read directly instead.
- No `lat check` was run (forbidden by the batch rules and out of scope for this read-only
  audit).
- No source, test, catalog, configuration or `lat.md` file was modified; all writes are
  confined to this directory.
