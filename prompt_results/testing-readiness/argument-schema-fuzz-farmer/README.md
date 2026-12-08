# Argument / schema fuzz farmer

Index and verdict for the tool-surface audit. Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime "not re-probed": no dispatcher probe, no test run, no model provider.

## Overall verdict

**Partially functional.** The boundary is real: arguments are normalized, Ajv validates against a declared schema, failures become structured `VALIDATION_ERROR` issues, and `classifyToolError` keeps agent mistakes separate from harness faults. The main gap is that dispatch validation for generated tools is closed over the *global* key union rather than the tool's own keys (`SCH-01`), so wrong-tool arguments are silently accepted. Attestation keys are computed as ignored but never disclosed (`SCH-02`).

Original verdict -> enhanced verdict: Partially functional -> Partially functional (unchanged). Enhancement pass: all four findings stand; `SCH-01` and `SCH-03` citations/details were corrected, `SCH-02` and `SCH-04` were confirmed, and `NEW-01` (Low) adds the `dry_run` admission-versus-advertisement mismatch. Counts: confirmed 2, corrected 2, invalidated 0, new 1.

## Technical vs economic result

- Technical: no crash path was found in the sampled validation code; oversized inputs are the main unbounded surface (`SCH-04`).
- Economic: caller grade/moisture/price attestations are not authoritative; price keys are disclosed, grade/moisture/health are not (`SCH-02`).

## Stage documents

| Stage | File | Result |
| --- | --- | --- |
| Schema coverage and dispatch schema | [stage-schema-coverage.md](stage-schema-coverage.md) | Partially functional; SCH-01, SCH-04 |
| Alias normalization | [stage-alias-normalization.md](stage-alias-normalization.md) | Functional |
| Error codes and envelopes | [stage-error-codes-envelopes.md](stage-error-codes-envelopes.md) | Functional; SCH-02 |
| Boundaries, phase and availability | [stage-boundaries-phase.md](stage-boundaries-phase.md) | Functional; SCH-03 |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
