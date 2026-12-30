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

