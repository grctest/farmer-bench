# Stage 5 — Tamper probe

Alter a sealed-result field and verify; does `verifySealedRunResultRecord` detect the tampering?

**Runtime probe [R]:** built a validated score card, sealed it with `createSealedRunResultRecord`, then made three independent modifications and called `verifySealedRunResultRecord` on each:

| Modification | Observed |
|---|---|
| `provenance.scoringHash → 'tampered'` (fingerprint left unchanged) | throws `Invalid sealed run result: provenance fingerprint does not match` |
| `score.profitCents → 999` | throws `Invalid run result record: score profit is inconsistent` |
| `provider → 'other'` | throws `Invalid sealed run result: provenance does not belong to this run` |

**What works [S].** `src/farmbench/runner/results.ts#verifySealedRunResultRecord:593-634` checks schema (`:596-600`), recomputes `resultProvenanceFingerprint(sealed.provenance)` (`:602-609`), rebuilds a v1 card through `validateRunResultRecord` (`:610-624`, which triggers the arithmetic checks at `:484-503`), and checks provider/model ownership (`:625-632`). `validateRunResultRecord:441-448` routes any `schemaVersion:2` value through the verifier, so the guard is on the live validation path.

**What is broken [S].** `asRunResultRecordView:434-438` is a plain cast that deliberately does not rebuild the object; any caller that uses it *without* first calling `verifySealedRunResultRecord` sees a v2 object typed as v1. The doc comment warns about this but there is no runtime guard. Also, tampering a field that is neither in provenance nor in the reconciled score (for example `modelSettingsJson` *with* a recomputed fingerprint) is not detectable by design — the hash covers what is in provenance only.

**Fix.** Make `asRunResultRecordView` private or require a verified token; add a regression test that asserts each of the three tamper classes throws.
