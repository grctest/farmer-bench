# Stage 8 — Evidence and settlement

Does a stub V9 record get rejected and a real boundary breach block release, or is V9 cosmetic?

**What works [S/R].** A real boundary breach is detected when measured inputs are provided (probe: undeclared tool → `pass:false`), a real secret is detected when supplied (probe: `exposedSecrets:['sk-live-123']` → `pass:false`), and missing V9 evidence fails closed (`gates.ts:522-524`). The gate reports an evidence string naming the observed values (`:509`).

**What is broken [S/R].** In the shipped paths, a stub `declaredToolsOnly:true` with empty arrays does pass V9 (runtime probe), and no production caller supplies secrets or public payloads to the measured collector. `--self-check` prints the stub in `capabilities` even though `release.v9` is measured; `--collect` prints only the measured-with-no-secrets version. `assertSeedDisclosure`/`promptParityGate` are unreachable. There is no release artifact that proves a secret scan actually ran with real values — V9 is partially cosmetic: boundary measurement is live, secret disclosure is not.

**Fix.** Supply real secrets/artifacts to the collector, remove the stub from `runSelfCheck`, wire the disclosure helpers into `evaluatePublicationGate`, and persist the measured V9 record (with its inputs' hashes) in `dist/release.json` and the validity report.
