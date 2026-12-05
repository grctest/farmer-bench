# Verification — pasture/grazing farmer (81)

Method: prompt + §1 lat (`land-water.md` Leases, `livestock-systems.md` Housing/grazing via grep, `finance.md`/`finance-night.md`, `scoring.md`, `tool-catalog.md` Field-and-animals/Money, `tool-plumbing.md` Livestock/Machinery groups) + `README.md`/`CHANGELOG.md` head; source-first grep/read. No bash/tests/lint/typecheck/lat/providers. `lat_locate` no matches ⇒ direct reads.

## Source-verified
- Symbols/callers: `grazingLeaseCents` (`parcel-transfers.ts:228+`); `createLeaseAgreement`; `checkRotation/grazePaddock/restPaddockGrowth` + constants 21/8/0.95 (`grazing.ts:80-92,221-398`); `pastureGrowthKgHa/grazingDaysAvailable/stockingDensityAuHa/overstocking*` (`housing-grazing.ts:57-137`, live callers in `livestock-tick.ts:1276-1293` and regrowth in `livestock.ts:427-443`); `pastureIntake` (`livestock-tick-helpers.ts:127-168`); `reserveCoverageDays/allocateSequentialShares` (`livestock-reserves.ts:274,528,678`); `creditGrazedIntake` (`housing.ts:482-503`); `validatePaddockState/establishPaddockResult/validatePastureAssignment/assertHousingInvariants` (`housing.ts:350-479,597-650`); tools `assign_pasture/manage_pasture/check_rotation/rotate_pasture/graze_paddock/fence_check/heat_paddock_water/establish_paddock` (`registry/housing.ts`, `registry/field-work.ts:1405+`); `failedInfrastructureKinds` gate via `validatePastureAssignment:464-471`.
- Caller-absence checks (grep): `extendPaddockRest(` — definition only; paddock restDays mutated only in graze (→0) and rotate-away rest (+7); scenario.ts — no `paddocks` seeding.
- Prompt reconciliation: F1 open (F-GRAZE-3), F2 open (F-GRAZE-4), F3 resolved on public path (stage 3/4, findings).

## Committed-artifact / historical
- `CHANGELOG.md` remediation claims treated as leads only; all load-bearing claims re-derived in current `src/`.

## Runtime-probed
- None (no probe authorized). Deadlock and mint are source-derived impossibilities/allowances (arithmetic over handler code), not observed runs; no runtime success claimed.

## Not verified
- `manureHandlingEconomics` traced only to its owner file (`grazing.ts`, per prompt note) — not linked to any persona stage outcome.
- Minified fallback-schema JSON (one-line) — tools here rely on generated schemas + `REQUIRED_TOOL_ARGS` groups visible in `registry.ts:307-324`; per-tool key lists not audited key-by-key.
