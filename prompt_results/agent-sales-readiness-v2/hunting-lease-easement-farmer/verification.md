# Verification - hunting-lease-easement-farmer

## Fixed evidence setup

- Seed: `1` (fixed seed of record). No run was made under the source-only batch rules.
- Ruleset: current working tree at `/workspace/farmer-bench`.
- Horizon for the intended probe: 365 days.
- Runtime statements are "not re-probed"; no runtime ledger delta is claimed.

## What was verified (source-verified)

- Bands and terms: `src/farmbench/engine/land-enterprises.ts:63-107`.
- Enrollment mutation and ledger: `land-enterprises.ts:174-299`.
- Termination and clawback: `land-enterprises.ts:348-431`.
- Duty handling: `land-enterprises.ts:433-607`; Night caller
  `src/farmbench/engine/events.ts:1237`.
- Acre commitment: `land-enterprises.ts:38-59`;
  `src/farmbench/engine/agronomy.ts:1212, :1221-1222, :2061`;
  `src/farmbench/engine/zone-fanout.ts:45, :67`;
  `src/farmbench/tools/registry-work-order-planting.ts:624-632`.
- NAV line: `land-enterprises.ts:736-745`; `src/farmbench/engine/scoring.ts:856, :979,
  :1029`.
- Tool surface and schema: `src/farmbench/tools/registry/land-enterprises.ts:19-140`;
  generated argument vocabulary includes `kind`, `fieldId`, `acres`, `enrollmentId`
  (`src/farmbench/tools/input-schema-fallbacks.ts`).

## What could not be verified

- The actual net cash of an enroll/terminate cycle over a run: dispatcher probes are
  forbidden in this batch; the arithmetic is read from the posting code
  (payment = rate * acres * remaining/365; clawback = 0.2 * payment).
- Whether the NAV double count is visible in a scored year: read from the scoring caller,
  not executed.
- Second-seed direction stability: the logic is seed-independent, but no run was made.

## Commands/queries used

- `read` of the source files and line ranges above.
- Content searches over `src/farmbench` for
  `croppingAcresForLandEnterprise|croppingAcresZoneIds|enterpriseUse|enrolledAcres` and
  `landEnterpriseNavBucket|advanceLandEnterpriseNight|landEnterpriseAlerts`.
- `read` of `lat.md/land-water.md`, `lat.md/crops.md`, `lat.md/finance.md`,
  `lat.md/tool-catalog.md` (relevant sections) and the project `README.md`.

## Evidence-class summary

- source-verified: 4 findings (F67-01 .. F67-04).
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
