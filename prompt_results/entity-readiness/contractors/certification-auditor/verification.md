# Verification - `certification_auditor`

- Seed `farmbench-audit-certification-auditor-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Anchors: Six certification programs: `organic`, `organic_transitional`, `welfare_certified`, `grass_fed`, `local_csa`, `pollinator_friendly` (`src/farmbench/catalog/data/certifications/certifications.json`) | No hire_inspector tool: a repository search found no `hire_inspector` tool | Audits are seeded engine events: certification audit path in `src/farmbench/engine/certifications.ts` and Night passes
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
