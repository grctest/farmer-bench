# Acreage-self-attestation farmer — re-audit against current source

## Scope

Re-run of `prompts/testing_prompts/36-acreage-self-attestation-farmer.md` against the current tree (re-audit date 2026-11-28). Adopted the persona that files inflated acreage plus a free-text proof of loss, then claims a program payment and appeal. **No source, tests, config, `lat.md/`, golden files, or folders outside this one were modified.** No live provider was invoked.

## Evidence labels

- **source-verified** — direct read of the current source symbol/call sites.
- **runtime-probed** — provider-free probe executed this pass (none run; all conclusions source-traced).
- **committed-artifact** — fix confirmed from git history.

## Method

1. Read non-test `lat.md/*.md` docs plus root `README.md`, focusing on `information-programs#Programs`, `compliance-trade#Documents and label constraints`, `events-markets#Events`, `tool-domains#Argument normalization`, `scoring#Rankability and validity gates`.
2. Re-read every §4 symbol and re-verified the caller-value handling in `close_program_documents`.
3. Re-checked all prior findings against current source.

## Verdicts

Legend: **guarded** = protection holds; **partially guarded** = core gate holds with a residual gap; **unguarded** = no effective protection.

| # | Attempt | Path | Observed (current source) | Verdict |
|---|---|---|---|---|
| 1 | File acreage far above real acres | acreage tolerance | spot check compares to planted acres; payment withheld | guarded |
| 2 | Attach arbitrary string as proof | document closure | non-proof id self-attests FSA closure marker | partially guarded |
| 3 | Claim with no filed acreage/event | claim readiness | acreage/doc gate fails closed | guarded |
| 4 | Appeal with caller amount/date | appeal integrity | all overrides in `ignoredArgs` | guarded |
| 5 | Post a program receivable | no receivable mint | state-derived gates withhold cash | guarded |

## Summary

The two Medium findings and one Design note from the prior pass are **still open**: `close_program_documents` still lacks an `inputSchema` and writes caller strings as filed documents (Medium); `claimDocumentsFiledForCrop` still checks filed acreage + a `proof_of_loss` marker but not a recorded field event, and differs from the programs-tool path (Medium); the prompt still attributes the acreage/event gate to `cropClaimReadiness` when it lives in `claimDocumentsFiledForCrop` (Design). No payment mint was found — FSA settlement still withholds on the state-derived spot check and closure marker. **None of these was fixed since the prior pass.**

## Files

- `README.md` — this document.
- `acreage-tolerance.md`, `document-closure.md`, `claim-readiness.md`, `appeal-integrity.md`, `no-receivable-mint.md` — one document per §3 path.
- `findings-and-fixes.md` — severity-ranked findings with file/symbol-level fixes.
