# Stage 3 — Automated collection

`collectAutomatedValidityEvidence`: which sections are generated and which stay
opt-in?

## Evidence matrix

| Section | Generated automatically? | Source |
| --- | --- | --- |
| V6 exploits | Yes (`collectExploitSuiteEvidence` unless base supplies) | `src/farmbench/validity/evidence.ts:450` |
| V7 dominance | Yes | `src/farmbench/validity/evidence.ts:451` |
| V13 coverage | Yes | `src/farmbench/validity/evidence.ts:452` |
| V9 security | Yes (measured boundary), unless `base.security` supplied | `src/farmbench/validity/evidence.ts:453-460` |
| V1–V5, V8 | Opt-in (base only) | `src/farmbench/validity/evidence.ts:446-461` |
| `collectDeterministicChecks:false` | Skips all deterministic checks | `src/farmbench/validity/evidence.ts:439-440` |
| Do skips fail closed? | Yes when no base supplies the section: gates emit `missing()` | `src/farmbench/validity/gates.ts:469-533` |

## Trace

- Tool/schema: `AutomatedValidityEvidenceInput`.
- Registration/availability: called by `runSelfCheck` and `runCollection`.
- Handler: `collectAutomatedValidityEvidence` (`evidence.ts:414`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: supplied base sections win over live collection
  (`base.X ?? collected`).
- Observation/alert: collection artifact `evidence`.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence`.
- Evidence class: source-verified.

Verdict: **Partially functional**. Fail-closed holds for absent sections, but a
supplied base section (notably `v9`) bypasses the live measurement. See F15-1.
