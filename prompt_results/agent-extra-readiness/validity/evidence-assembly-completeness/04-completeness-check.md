# Stage 4 — Completeness check

Verdict: works in the publication path; absent from the release and collection paths. Evidence: source-verified.

`evidence.ts#validityEvidenceComplete:90-96` returns `report.publishable && report.results.length >= 9` — i.e. every emitted gate passes and at least nine results exist (V10 is conditional). Its live caller is `publish-gate.ts#evaluatePublicationGate:51-55`, where `allowed = report.publishable && verifiersSatisfied && evidenceComplete`; the reason string names `validity evidence is incomplete` (`:63-65`).

`runSelfCheck` and `runCollection` in `scripts/validity-gates.ts` never call the helper and emit no `complete` field (E15-F4). Since `RELEASE_COMMANDS` runs `--self-check`, the release path does not apply the documented completeness predicate.
