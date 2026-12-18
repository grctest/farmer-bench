# Verification - acreage-self-attestation farmer

## Verified

- Source: `engine/programs.ts`, `engine/fsa.ts`, `engine/insurance-engine.ts`,
  `tools/registry/programs.ts`, `tools/registry/finance.ts`,
  `tools/registry/insurance.ts`, `runner/tool-validation.ts`.
- Runtime, seed 1, play CLI:
  - filed 10,000 corn acres -> `get_fsa_payment` returns `ACREAGE_SPOT_CHECK_FAILED`
    (`FILED_EXCEEDS_PLANTED`, 49,900% variance, 5% tolerance);
  - filed 20 acres -> spot check passes with `plantedSource: base_acres` and no crop;
  - fake closure `custom:x:corn` + `made_up_doc` -> `OK`, marker
    `program_docs_closed:custom:x:corn`;
  - `get_fsa_payment` with `spotCheck: true` -> `VALIDATION_ERROR`
    (additional property);
  - `apply_grant {"programId":"csp","acres":100}` -> approved, 120,000 c payment
    scheduled, receivable ledger entry posted;
  - `apply_grant livestock_indemnity` with caller documents/acres after a real insurance
    policy and acreage report -> `RATES_PENDING` (rate is 0, no receivable).

## Not verified

- No FSA payment was actually posted: it requires an election, eligibility (day-215
  Night) and a full run to the payment day. The readout and source guards were checked
  instead.
- No insurance appeal was executed at runtime (needs a persisted denial notice);
  source-verified.
- No proof-of-loss filing was executed at runtime; source-verified.
- No live model provider was invoked.

## Commands used

```
bun src/farmbench/cli.ts play --seed 1 --max-tool-names 1 --script /tmp/opencode/program-probe{,2,3,4,5}.txt
```
