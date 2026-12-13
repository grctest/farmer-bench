# Verification - `eco-biodiversity`

How this audit was produced and what was not executed. No runtime probe was
performed.

## Environment

- Workspace: `/workspace/farmer-bench`, readable throughout; no EIO.
- Target folder: `prompt_results/entity-readiness/programs/eco-biodiversity/`.
  The previous run's files were replaced by this audit.
- Nothing outside the target folder was written.

## Executed

Static reads of `src/farmbench/engine/ecosystem-markets.ts`,
`src/farmbench/engine/imagery.ts`,
`src/farmbench/engine/certifications.ts`,
`src/farmbench/engine/scoring.ts`,
`src/farmbench/engine/compliance.ts`,
`src/farmbench/tools/registry/advanced-systems.ts`,
`src/farmbench/tools/registry/programs.ts`,
`src/farmbench/tools/registry/imagery.ts`,
`src/farmbench/tools/registry/records.ts`,
`src/farmbench/engine/operations-log.ts`,
`src/farmbench/engine/state/invariants-advanced-systems.ts`,
`src/farmbench/catalog/ecosystem-markets.ts` and
`src/farmbench/catalog/data/ecosystem-markets/programs.json`.
Caller searches for `programStackingAllowed`, `ecosystemStackingConflict`,
`certificationHabitatWorkRecorded`, `ecosystemImageryEvidence`,
`ecosystemCreditsNavCents` and `expireEcosystemRecordsForState`.

## Not executed

- `bun test`, the check chain and `lat check` (out of scope per RULES.md).
- No dispatcher probe, app run or live model provider.

## Documentation note

`lat.md/plan-prompts.md` (cited by the prompt) does not exist in this tree; the
contract was taken from the prompt itself and the surrounding `lat.md` pages.

## Stage coverage

| Prompt stage | Document | Verdict |
|---|---|---|
| 1 Catalog identity | `stage-01-catalog-identity.md` | row is the authority; not enumerable |
| 2 Eligibility | `stage-02-eligibility.md` | practice/crop gate rejects labels |
| 3 Enrollment | `stage-03-enrollment.md` | season tool shortens the term (EB-03) |
| 4 Evidence authority | `stage-04-evidence-authority.md` | log-bound; imagery advisory (EB-02) |
| 5 Payment, permanence, stacking | `stage-05-payment-permanence-stacking.md` | catalog-priced; acre-year key and certification overlap |

## Independent checks

- Duplicate registration: each ecosystem tool appears once.
- Schema parity: no caller price; no `practiceVerified` argument.
- Caller-forged values: `loggedActions` must match persisted log entries;
  `measurementUncertaintyPct` remains caller-controlled (EB-05).
- Units: `habitat-acre-year`, credits to thousandths, payment to whole cents.
- Invariants: `assertEcosystemRecord` rejects duplicate ids, unknown fields,
  bad dates and unbounded credits.
- Repeatability: the per-record-year gate repeats; the acre-year key does not
  (EB-01).

## Overall verdict

**Partially functional.** The evidenced, catalog-priced payment and clawback are
live; the advisory remote-sensing path, term override, acre-year key, status
gate, caller uncertainty, program discoverability and certification overlap are
material gaps. Economics are not established without a runtime probe.
