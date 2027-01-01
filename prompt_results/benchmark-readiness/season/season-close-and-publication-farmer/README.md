# Season-close and publication farmer — audit report

Lens: a season closes only when every completed attempt has a valid archive, every failure is classified, harness failures have a same-seed replacement, and published boards, reports and costs include only rankable attempts.

## Documents

| Stage | Document |
| --- | --- |
| 1. Leaderboard build | [01-leaderboard-build.md](01-leaderboard-build.md) |
| 2. Season report | [02-season-report.md](02-season-report.md) |
| 3. Archive verification | [03-archive-verification.md](03-archive-verification.md) |
| 4. Cost report | [04-cost-report.md](04-cost-report.md) |
| 5. Closure | [05-closure.md](05-closure.md) |
| 6. Harness replacement | [06-harness-replacement.md](06-harness-replacement.md) |
| 7. Archive seal | [07-archive-seal.md](07-archive-seal.md) |
| 8. Seed commitment | [08-seed-commitment.md](08-seed-commitment.md) |
| 9. Disclosure guard | [09-disclosure-guard.md](09-disclosure-guard.md) |
| 10. Strict publication path | [10-strict-publication.md](10-strict-publication.md) |
| 11. Evidence | [11-evidence.md](11-evidence.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The closure/publication surface is live and all audit findings are now implemented and verified. Leaderboards filter through `isRankable`, reports carry the no-action policy, `leastLoss` and NAV audits, costs key by provider+model and stay null without a rate, closure/seed-disclosure/replacement guards throw, `runSeasonCli` binds archive bytes into an `archiveContentSeal`, `get_season_manifest` verifies content hashes and seals, `assertSeasonCloseable` rejects dangling archive paths, and `readPublicationSeasonManifest` enforces the sealed, archive-verified, content-sealed path. See the Implementation status section of [findings-and-fixes.md](findings-and-fixes.md) for per-finding evidence and verification.

### Implementation summary (2026-12-31)

- F1 implemented: CLI archive-content reader + content seal; harness failures now archive their run directory.
- F2 implemented: read-only manifest tool validates content hashes and seals through `readSeasonManifestSync`.
- F3 implemented: closure verifies archive existence (and content when supplied).
- F4 implemented: publication requires `archiveContentSeal` and an archive on every attempt.
- F5 implemented: `writeSeasonReport` `attempts` requirement documented in `lat.md/season-workflows.md#Reports`.

## Method

- Read `lat.md/season-workflows.md#Reports`, `#Cost and closure reporting`, `lat.md/scoring.md#Rankability and validity gates`, `lat.md/validity.md#Publication gates`, `lat.md/validity-evidence.md#Capabilities and disclosure`, root `README.md`.
- Traced `src/farmbench/season/{reports,manager,manifests,orchestration}.ts`, `src/farmbench/runner/{results,rankability}.ts`, `src/farmbench/validity/gates.ts`.
- Ran a fixed-seed in-process scripted season probe (no live provider) plus read-only CLI commands.

