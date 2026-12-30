# Verification

Re-verification on 2026-12-30 against the current `src/` and `lat.md/` tree, plus fixed-seed
dispatcher/engine probes on `--seed 1`.

## Source anchors (source-verified)

| Anchor | Present | Exported | Occurrences in `src/` (non-test) |
|---|---|---|---|
| `src/farmbench/engine/land-enterprises.ts#LAND_ENTERPRISES` | yes | yes | 9 |
| `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` | yes | yes | 3 |
| `src/farmbench/engine/land-enterprises.ts#terminateLandEnterprise` | yes | yes | 3 |
| `src/farmbench/engine/land-enterprises.ts#croppingAcresForLandEnterprise` | yes | yes | 9 |
| `src/farmbench/engine/land-enterprises.ts#landEnterpriseAlerts` | yes | yes | 5 |
| `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries` | yes | yes | 3 |

Also verified in the current tree: `advanceLandEnterpriseNight` is wired into the Night sweep
(`src/farmbench/engine/events.ts:1234`), `landEnterpriseAlerts` is merged into the observation
alerts (`src/farmbench/engine/observe-views.ts:7670`), `landEnterpriseStatusView` is attached
to the observation (`src/farmbench/engine/observe.ts:901`) and to the status tool, and
`landEnterpriseNavBucket` feeds the NAV memo line (`src/farmbench/engine/scoring.ts:929`).

## lat.md references (source-verified)

| Reference | Resolved |
|---|---|
| `lat.md/land-water.md#Reconsidered land enterprises` | yes |
| `lat.md/land-water.md#Leases` | yes |
| `lat.md/crops.md#Crop development` | yes |
| `lat.md/finance.md#Ledger` | yes |
| `lat.md/tool-catalog.md#Crop and animal expansion` | yes |

## Runtime probes (runtime-probed)

| Probe | File | Result |
|---|---|---|
| Full dispatcher loop (orientation → tenure gate → buyout → enrolment → acre removal → duty → clawback → re-enrol guard) | `probes/probe-hunting-lease-easement.seed1.ts` | 16 JSONL records, all commands completed; see below |
| Night duty breach + year-end expiry sweep | `probes/probe-hunting-lease-breach.ts` | breach notice, 20,000c clawback, expiry frees field |
| Partial enrolment (39/40 acres) then 40-acre planting order | `probes/probe-hunting-lease-partial.ts` | `253,500c` paid, `enterpriseUse` null, planting order accepted |

Key probe observations:

- `enroll_land_enterprise` before tenure is real -> `PRECONDITION_FAILED`
  (`enablingTool: create_lease`); `create_lease` -> `ALREADY_HELD`; `buy_land` -> `OK`
  (`7,344,000c`).
- Enrolment books `gov_payments +260,000c`, `cash +260,000c`, sets
  `enterpriseUse: 'conservation_easement'`.
- `plant_field` on the committed field -> `PRECONDITION_FAILED`
  (`enablingTool: terminate_land_enterprise`).
- `honour_land_enterprise_duty` with a wrong code -> `HARNESS_ERROR`
  (unregistered code `UNKNOWN_DUTY`).
- `terminate_land_enterprise` -> `OK`, `-52,000c` (20% clawback), field cleared.
- Forged `annualPaymentCentsPerAcre` -> `VALIDATION_ERROR`, no state change.

## Probe gap

A 30-day `end_phase {wake_in_days: 30}` sleep took 245,595 ms in this environment
(`{"elapsedMs":245595,"code":"OK","day":31,"year":0,"phase":"morning"}`). The full 365-day
fixed-seed season was therefore not run; recorded as finding **F8**.
