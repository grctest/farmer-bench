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

## Re-verification after implementation (2026-12-31)

Commands run (narrow, per-file):

| Command | Result |
|---|---|
| `bun test tests/land-enterprise-gates.test.ts` | 13 pass / 0 fail (64 expect calls) |
| `bun test tests/unit/engine/land-enterprises.test.ts` | 13 pass / 0 fail (53 expect calls) |
| `bun test tests/unit/engine/v6-conservation-lease-fixes.test.ts tests/unit/engine/enh-slice-15.test.ts` | 27 pass / 1 fail — the failure is `enh-slice-15` "an underscore proof id is not treated as a crop proof by closure" (proof-of-loss, unrelated to land enterprises, pre-existing) |
| `bun run probes/probe-hunting-lease-easement.fixed.seed1.ts 1` | 8 JSONL records, all as expected (below) |
| `bun run probes/probe-hunting-lease-partial.ts 1` | `ACRES_EXCEED_CROPPABLE {croppingAcres: 1}` |
| `bun run probes/probe-hunting-lease-breach.ts 1` | duty breach notice + 20,000c clawback + expiry frees the field |
| `bun run probes/probe-hunting-lease-sleep.seed1.ts 1 1` | `elapsedMs: 13362`, `clock: day 2 morning` |
| `bun run lat check` | 300 pre-existing repo-wide errors, none in `lat.md/land-water.md` (checked with `lat check md` and `lat check code-refs`, no land-water hits) |

Fresh seed-1 dispatcher evidence (`probes/probe-hunting-lease-easement.fixed.seed1.output.jsonl`):

```
orientation: bands carry dutyId + paymentDueDayAdvisory; tenureEligibility [{F-001, tenureEligible: true}]
enrol easement on the starting lease   -> OK, 260000c, enterpriseUse conservation_easement
duty: unknown code                      -> UNKNOWN_DUTY (registered)
duty: stable dutyId alias "stewardship"-> OK
duty: second honour                     -> ALREADY_RESOLVED
masks plant on committed field          -> PRECONDITION_FAILED (enablingTool terminate_land_enterprise)
termination: early exit                 -> OK, -259288c, enterpriseUse cleared
same-year re-enrol after termination    -> DUPLICATE_ENROLLMENT (enablingTool get_land_enterprise_status)
```

The earlier probe files and their `.output.jsonl` records are left untouched as historical
evidence of the pre-fix state; the `*.fixed.seed1.*` files are the post-fix probe run.

### Changed files

- `src/farmbench/engine/land-enterprises.ts` — `dutyId` on the profiles/bands/duties,
  `honourLandEnterpriseDuty` alias match, `EXPIRED` on an expired term, `tenureEligibility`
  on `landEnterpriseStatusView`.
- `src/farmbench/engine/agronomy.ts` — per-field `cropGdd` scaled by `croppingFractionForField`.
- `src/farmbench/engine/state/invariants-advanced-systems.ts` — `'seed'` added to
  `SHOCK_CATEGORIES` (adjacent pre-existing blocker).
- `src/farmbench/tools/tool-codes.ts` — `UNKNOWN_DUTY`, `DUTY_OVERDUE` registered.
- `src/farmbench/tools/registry/land-enterprises.ts` — hand-written input schemas with
  `required` for all four tools.
- `tests/land-enterprise-gates.test.ts` — updated the partial-enrolment test to assert
  croppable-share scaling, added 6 regression tests.
- `lat.md/land-water.md` — documents the scaling, `dutyId` alias and `tenureEligibility`.
