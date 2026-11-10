# Security and Integrity Note

**Scope:** the local FarmBench CLI, provider adapters, tool boundary, run data,
archives and release checks. This note records the threat model and the automated
checks behind M11-04.

## Threat model

| Asset                | Threat                                                                     | Mitigation                                                                                                                                                      |
| -------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Provider credentials | Leak through logs, prompts, bundles or errors                              | Environment/secret-store only; logger redaction; provider diagnostics redact token shapes; bundles never include environment                                    |
| Simulation state     | Hidden future state, seed or RNG exposure to the model                     | Curated observations only; no RNG/future/oracle tools; tool-boundary capability probes                                                                          |
| Tool boundary        | Shell, filesystem, arbitrary network or operator routes reachable by model | Registry allowlist; no system tools; architecture and capability tests                                                                                          |
| Dependency graph     | Unreviewed or mutable transitive code                                      | Committed `bun.lock` with sha512 integrity records; direct-dependency presence check; floating-range findings reported                                          |
| Run evidence         | Tampering with saved scores or transcripts                                 | Per-file checksums, archive root hash, saved-score report reconciliation                                                                                        |
| Human/model boards   | Human rows contaminating AI rankings                                       | Human baseline records carry a separate `kind` and `modelRowsExcluded: true`; the report builder rejects non-human rows and writes separate record/report files |
| Live provider tests  | Credentials or prompts leaking through test output                         | Live tests are opt-in and skipped without credentials/server; adapter diagnostics redact token shapes before reporting                                          |

## Automated checks

```bash
bun run scripts/check-security.ts        # fail on high-severity findings
bun run scripts/release-check.ts         # release metadata and required gates
bun run scripts/release.ts               # local dry-run release gate
```

`check-security.ts` performs:

- secret-pattern scans across `src/`, `scripts/`, `tests/` and `docs/` (API HTML
  output is skipped);
- lockfile version, package integrity and direct-dependency audit;
- dependency-pinning review (floating ranges are medium findings, not hidden);
- logger redaction probe using a synthetic secret.

`farmbench models` uses provider preflight and redacted diagnostics only; it
never prints API keys or raw headers. Live OpenRouter/Ollama tests remain outside
the default `bun test` path unless the operator explicitly provides
`OPENROUTER_API_KEY`/`FARMBENCH_LIVE_OPENROUTER_MODEL` or a reachable local
Ollama daemon. Season manifests, season reports and human-baseline records are
separate artifacts; none of them embed environment variables or credentials.

## Release criteria

A release candidate passes when no high-severity security findings remain, the
locked dependency graph resolves, the golden/archive/smoke checks pass, and the
metadata report is written to `dist/release.json`. Medium findings such as
floating dependency ranges are reviewed by the operator before publication.

## Reporting

Report vulnerabilities privately to the repository maintainers. Do not include
live credentials, run seeds, private run bundles or exploit transcripts in public
issues. Redacted reproductions with the affected version and command are enough
to start triage.
