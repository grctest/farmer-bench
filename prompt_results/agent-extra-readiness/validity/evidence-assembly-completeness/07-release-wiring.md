# Stage 7 — Release wiring

Verdict: broken for completeness. Evidence: source-verified + runtime-probed.

`scripts/release.ts#RELEASE_COMMANDS:101-112` runs `--self-check --baseline committed`. `runSelfCheck:280-285` calls `collectAutomatedValidityEvidence()` with no external V1–V5/V8, so `evidence` always has only `v6,v7,v9`; `release.publishable=false` in every probe. No release step invokes `evaluatePublicationGate`, the only caller of `validityEvidenceComplete`.

The release step currently fails for an unrelated reason as well: `baselineGate.pass=false` with `cash_out:1 heuristic 15075711c <= baseline 17243161c` (runtime-probed). A genuine completeness regression is therefore unobservable at release (E15-F1).

Fix: run `--collect --base <required external evidence>` and a `validity publish --evidence …` step in `RELEASE_COMMANDS`, and fail on `complete:false`.
