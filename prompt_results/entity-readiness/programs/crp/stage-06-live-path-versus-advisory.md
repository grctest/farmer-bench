# Stage 6 - Live path versus advisory (`crp`)

Which CRP helpers are wired into production. Evidence setup: seed 42, ruleset
`standard`, opening scenario "standard diversified farm", horizon 365 days;
**no runtime probe**.

## Evidence matrix

| Helper | Production caller | Exact source symbol | Evidence class |
|---|---|---|---|
| `crpRentalNight` | Yes - finance Night chain | `finance-system.ts:189` | source-verified |
| `enroll_crp` / `unenroll_crp` | Yes - agent tools | `leases.ts:2139`, `:2277` | source-verified |
| `crpEnrollmentEffects` | Yes - returned by `enroll_crp`; output not applied | `leases.ts:2266-2273` | source-verified |
| `crpAnnualPaymentCents` | Yes - Night and `enroll_crp` response | `transfers-night.ts:424`; `leases.ts:2267` | source-verified |
| `crpPaymentDay` | Yes - Night day gate, `get_programs`, alerts | `transfers-night.ts:363`; `observe.ts:1391`; `observe-alerts.ts:936` | source-verified |
| `crpContractYears` | No caller | `calibrated-finance.ts:404-412` | source-verified |
| `crpCatalogParcelEligible` | No caller (enrolment reads the catalog feature directly) | `programs.ts:275-279`; `leases.ts:2155-2158` | source-verified |
| `allocateExtendedPrograms` | No production caller (public re-exports only) | `public/engine.ts:278`; `public/engine-finance.ts:196` | source-verified |
| `apply_grant` CRP branch | Live redirect to `enroll_crp` (intentional) | `registry/programs.ts:517-541` | source-verified |

## Trace

The prompt's premise that `crpEnrollmentEffects` has no production caller is
**not confirmed** by current source: `enroll_crp` calls it and returns its
result. It is advisory in effect because nothing applies its numbers, but it is
not dead code. The same paragraph of `lat.md/information-programs.md:35` calls
it a "published advisory helper", which is half right.

`allocateExtendedPrograms` is genuinely uncalled in production; only the public
barrels re-export it. Any document claiming it routes live program allocation
is stale.

Two CRP helpers are dead: `crpContractYears` (the term midpoint) and
`crpCatalogParcelEligible` (the catalog-feature predicate). Their absence of
callers is consistent with the term being readout-only and the eligibility
check being inlined in `enroll_crp` (CR-08).

## Gate classification

- **Live path: pass** - rental settlement and tools are wired.
- **Advisory boundary: partial** - `crpEnrollmentEffects` is live-but-advisory;
  `allocateExtendedPrograms` is dead.
