# Stage 5 - Missing-section report

**Question:** does `missingEvidenceSections` return the specific gate ids that failed?

## What the docs promise

`lat.md/validity-evidence.md` § *Automated evidence assembly*: "missingEvidenceSections
names every failing gate id." `lat.md/validity.md` § *Publication gates*: each
`ValidityGateResult` carries its own `evidence` string so a no-publish decision names the
failing gate and the observed numbers.

## What the code actually does

`src/farmbench/validity/evidence.ts#missingEvidenceSections` (evidence.ts:429-436):

```ts
return validityReleaseReport(evidence, verifiers)
  .results.filter((result) => !result.pass)
  .map((result) => result.id);
```

It maps over the *evaluated results only*. `evaluateValidityGates` always evaluates
V1-V9 and V13, and appends V10/V11/V12 only when their sections are present
(gates.ts:508-602).

## Live-caller chain

`scripts/validity-gates.ts#runCollection` (validity-gates.ts:699) →
`missing: missingEvidenceSections(evidence, production.verifiers)` → `output.missing`
serialized at validity-gates.ts:688-706. Nothing else in `src/` or `scripts/` calls it
(the public facet re-exports it via `public/ops-validity.ts:48-55`).

## What works

- For the mandatory set it does exactly what it says: with a base omitting V1-V5/V8 the list
  contains V1, V2, V3, V4, V5, V8 and V13 (V6 also appears today because of C1; V7 and V9
  pass on a clean tree).
- The result objects also carry human-readable evidence strings naming the observed
  numbers, so a nonzero `--collect` run is diagnosable.

## What is broken or missing for an AI agent

- **M1 (Medium):** the list is artifact-only. It is written to the JSON output but never
  drives `publishable` or the exit code (validity-gates.ts:686-708). The block happens
  through `publishable`, not through this report.
- **M1 (Medium):** absent conditional gates are invisible. With no nightly or disclosure
  evidence, V11 and V12 are not evaluated at all and never appear in `missing` - even
  though strict publication (the CLI default) requires them. An agent reading `missing`
  would conclude the bundle is nearly complete when strict would refuse it.
- `missing` also cannot distinguish "absent" from "present but failing"; both are just an
  id. The `report.results` array does carry the distinction in its evidence text, but
  `missing` throws that away.

## Fixes

- Compute the report as `failing results ∪ missingMandatoryGateIds(presentGateIds)` and,
  when the strict profile applies, `∪ (STRICT_RELEASE_GATE_IDS - passing ids)`.
- Make `publishable` require an empty report (single source of truth with the publication
  gate).
- Optionally return `{id, pass, present, evidence}` rows instead of bare ids.

## Verdict

Partially works: it names failing evaluated gates correctly, but it is advisory-only and
blind to the conditional gates that strict publication requires.
