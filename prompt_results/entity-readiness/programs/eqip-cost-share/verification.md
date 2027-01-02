# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree for `prompts/plan-prompt/program-08-eqip-cost-share.md`. No fixed-seed
dispatcher probe was run; every claim in this report is `source-verified` (plus
`committed-artifact` where a test is cited).

## Source symbol anchors

Identifier occurrences count every occurrence in `src/` (declaration, imports,
re-exports, callers).

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` | Live caller |
|---|---|---|---|---|---|
| `src/farmbench/engine/programs.ts#evaluateExtendedProgram` | yes | yes | yes | 8 | `apply_grant` (2 call sites), `allocateExtendedPrograms` (advisory) |
| `src/farmbench/engine/programs.ts#programStackingConflict` | yes | yes | yes | 9 | `programStackingAllowed`, `apply_grant`, `enroll_crp` |
| `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_PROGRAMS` | yes | yes | yes | 24 | EQIP definition, CRP, FSA |
| `src/farmbench/engine/programs.ts#allocateExtendedPrograms` | yes | yes | yes | 4 | **none** (public barrels + manifest only) → EQ-04 |
| `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` | yes | yes | yes | 2 | internal infrastructure-service only; no EQIP caller → EQ-05 |
| `src/farmbench/engine/tax.ts#recordedTaxElectionAssetClass` | yes | yes | yes | 2 | n/a (out of scope) |
| `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded` | yes | yes | yes | 2 | `certificationPracticeReady` (ucertification, out of scope) |
| `src/farmbench/engine/calibrated-finance.ts#eqipReimbursementLagDays` | yes | yes | yes | 1 | **no live caller** (tests only) → EQ-01 |
| `src/farmbench/engine/calibrated-finance.ts#eqipCoverCropRateCentsPerAcre` | yes | yes | yes | 3 | EQIP definition |
| `src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight` | yes | yes | yes | 3 | `finance-system.ts:172` |

## Source files cited

- `src/farmbench/tools/registry/programs.ts` — present
- `src/farmbench/tools/registry/observe.ts` — present
- `src/farmbench/tools/registry/leases.ts` — present
- `src/farmbench/engine/programs.ts` — present
- `src/farmbench/engine/calibrated-finance.ts` — present
- `src/farmbench/engine/finance/transfers-night.ts` — present
- `src/farmbench/engine/finance/compliance-night.ts` — present
- `src/farmbench/engine/compliance.ts` — present
- `src/farmbench/engine/infrastructure-service.ts` — present
- `src/farmbench/engine/certifications.ts` — present
- `src/farmbench/engine/tax.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/tools/registry.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/information-programs.md` | yes |
| `lat.md/compliance-trade.md#Certifications` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/enterprise-economics.md#Ancillary income` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/finance-night.md` | yes |

## Tool-surface verification

| Check | Result |
|---|---|
| `apply_grant` registered in `TOOL_REGISTRY` | yes (`registry.ts:176`, `programsToolEntries`, order 24) |
| `apply_eqip_preapproval` registered | yes (order 24.2) |
| `eqip` program definition present | yes (`COST_SHARE_DEFINITIONS.eqip`) |
| Tool schema exposes `field_id`, `practice`, `acres` | yes (generated `docs/reference/tools/programs.json` / `programs-2.json`, 404-property shared schema) |
| Phase availability | `M/A/E` (3 of 4 phases) for both tools |
| Result codes registered in `tool-codes.ts` | yes (`PRACTICE_BEFORE_APPROVAL`, `CONSERVATION_NONCOMPLIANCE`, `PROGRAM_CONFLICT`, `FUNDS_EXHAUSTED`, `ALREADY_APPLIED`, `ALREADY_PREAPPROVED`, `INVALID_APPLICATION`) |

## Evidence-class ledger

| Evidence | Class |
|---|---|
| Symbol/file/anchor resolution, call-site traces, arithmetic | `source-verified` |
| `tests/programs-authority.test.ts`, `tests/unit/tools/enh-eqip-binding.test.ts`, `tests/unit/tools/enh-eqip-cost-basis.test.ts`, `tests/unit/engine/wave-i-certifications-programs.test.ts` | `committed-artifact` (dated evidence, not proof of today's runtime) |
| Fixed-seed dispatcher run | **not performed** |
| Prior matching audit findings EQ-01…EQ-07 | `historical` (re-verified against source here) |

## Checks performed

- Direct reads and `rg` searches over `src/`, `lat.md/`, `tests/`, and the
  generated `docs/reference/tools/` schemas.
- Arithmetic re-derivation of the EQIP payment formula from the current
  constants (3,800 c/ac midpoint; 50% share; 40-ac opening field cap 152,000 c).
- No `bun test`, full check chain, or live model provider was run.

## Summary

- Anchors checked: 10
- Missing anchors: 0
- Unexported anchors: 0
- Anchors with no live caller: 2 (`allocateExtendedPrograms`,
  `eqipReimbursementLagDays`)
- lat.md references unresolved: 0
- Runtime-probed claims: 0
- Finding IDs reported: EQ-01, EQ-02, EQ-03 (High), EQ-04, EQ-05, EQ-06, EQ-07,
  EQ-08, EQ-09, EQ-10, EQ-11, EQ-12


---

# Post-implementation verification (2027-01-02)

The checks below were run against the fixed tree after implementing EQ-01..EQ-12.
The original audit checks above are historical evidence and are superseded by
this section where they differ.

## Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/eqip-cost-share.test.ts tests/unit/tools/enh-eqip-binding.test.ts tests/unit/tools/enh-eqip-cost-basis.test.ts` | PASS — 19 pass, 0 fail (new regression suite plus the two existing EQIP suites) |
| `bun test tests/unit/engine/wave-i-certifications-programs.test.ts -t "EQIP routes"` | PASS — 1 pass, 0 fail (dispatcher-end-to-end EQIP claim after preapproval) |
| `bun test tests/programs-authority.test.ts` | PASS — 8 pass, 0 fail |
| `bunx biome check --write <touched files>` | Completed; formatting fixed in 3 files; 17 non-blocking warnings (pre-existing non-null assertions) |
| `bun run lat check` | Exit 1 with 331 repository-wide pre-existing errors. Filtered output contains **no** error for `lat.md/information-programs.md` or the new EQIP symbols. Saved at `/tmp/lat-check.out`. |

## New regression coverage (`tests/unit/entity-readiness/eqip-cost-share.test.ts`)

11 tests, all passing, one per finding group:

- EQ-01: live lag is 90 days (band midpoint) and `dueDay = applicationDay + 90`.
- EQ-02: only practice-matching work orders and eligible expense accounts price
  the 50% share; unrelated work rejects rather than pricing the claim.
- EQ-03: retroactive preapproval returns `PRACTICE_BEFORE_APPROVAL`; a claim
  whose approval day postdates earliest practice work is refused; on-time work
  pays.
- EQ-06: a current-year `manure_runoff` violation blocks with
  `CONSERVATION_NONCOMPLIANCE`; a prior-year `crp_planting` violation does not.
- EQ-07: unknown practice returns `VALIDATION_ERROR` with `allowedPractices`.
- EQ-08: paid `eqip:` claim produces no `PROGRAM_APPLICATION_PENDING` notice
  while an `arc_plc:` application still does.
- EQ-09: `declaredCostCents` returns `CALLER_COST_REJECTED` (echoed in
  `ignoredArgs`); an unapproved claim returns `PREAPPROVAL_REQUIRED` with
  `enablingTool: apply_eqip_preapproval`.
- EQ-10: `crp:<other-parcel>` does not block; `crp:<field-parcel>` returns
  `PROGRAM_CONFLICT`.
- EQ-11: two practices on one field share the field acreage cap
  (`remainingAcres: 10` on the second claim).
- EQ-12/EQ-04: `get_programs` returns the EQIP readout (per-field enabling tool)
  and `allocation.advisoryOnly: true`.
- EQ-05: a failed ditch asset degrades `infrastructureServiceFactor` and scales
  the EQIP eligible cost/payment down.

## Probe note

`apply_grant`'s generated input schema previously rejected `practice`,
`fieldId`, `declaredCostCents` and the echoed caller assertions at the dispatcher
as `UNSUPPORTED`. The schema now declares those arguments, and the wave-i EQIP
dispatcher test exercises a real `apply_eqip_preapproval` → completed work →
`apply_grant` sequence end to end.

## Residual / environment-limited checks

- Whole-repo typecheck and full test suite were not run (parallel-work
  environment guidance).
- Golden/reference artifacts were not regenerated. Artifacts that pinned the old
  60-day lag or old preapproval error codes will compare differently; this is
  intentional.
- `lat check` still exits 1 due to unrelated pre-existing repository errors and
  in-progress edits from other workers; no error implicates this report's files.
