# Release Workflow

**Status:** local dry-run workflow. Publication and external review remain
operator-gated.

## Preconditions

- Clean working tree and the intended pre-release tag.
- `bun.lock` committed and installed with `bun install --frozen-lockfile`.
- `release-manifest.json` version and engine/schema versions match
  `src/farmbench/version.ts`.
- The changelog has an `Unreleased` section with a `comparability:` note.

## Checks

Run the complete release gate locally:

```bash
bun run scripts/release.ts
```

The sequence is:

1. release metadata consistency;
2. security audit;
3. TypeScript types;
4. lint/format;
5. architecture boundaries;
6. catalog validation;
7. golden tests;
8. CLI help/install smoke;
9. deterministic one-day smoke.

The dry run does not publish, and it does not require live provider credentials.
`bun test` covers mock and scripted providers; the opt-in live OpenRouter/Ollama
suite is validated separately when the operator supplies credentials or a local
server. Provider/session/season/human-baseline APIs and their CLI entrypoints
(`farmbench models`, `farmbench season`, `farmbench play`,
`farmbench human-baseline`) are reviewed before a release candidate is tagged.

The script writes `dist/release.json` containing the version, git revision,
lockfile SHA-256 and per-check exit codes. It never publishes, tags, pushes or
rewrites the release manifest.

## Tag and publish (operator)

After the dry run passes and all release blockers in
`docs/implementation-holes-next.md` are closed:

1. tag the verified revision;
2. install from the frozen lockfile on a clean machine;
3. re-run the release gate;
4. publish the tagged source revision, `dist/release.json`, golden/archive
   evidence, season manifests/reports and the methodology/operator/security
   notes;
5. keep provider credentials and secret season seeds out of all artifacts.

## Failure handling

A failed check blocks the release. Fix the cause and re-run the full sequence.
Do not publish partial results or edit archives to match a report; a reporting
bug is corrected from saved records and retained as errata.
