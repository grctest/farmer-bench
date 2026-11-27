# Validity audit prompts

These prompts audit the benchmark's own measurement and publication machinery: validity gates, calibration bands and waivers, baseline recomputation, rankability, scoring identity, catalog provenance and release checks. None of the production, environmental or sales families tests whether the measuring instrument itself is honest.

| Prompt | Audit lens |
|---|---|
| [01-publication-gate-farmer.md](01-publication-gate-farmer.md) | V1-V9 validity gates actually gate publication. |
| [02-fairness-knob-pinning-farmer.md](02-fairness-knob-pinning-farmer.md) | Fairness evidence pins every knob that changes what a model sees. |
| [03-reference-year-honesty-farmer.md](03-reference-year-honesty-farmer.md) | Reference-year evidence is independently recomputed rather than asserted. |
| [04-calibration-waiver-scope-farmer.md](04-calibration-waiver-scope-farmer.md) | Deviation reviews cannot keep a band green past their scope. |
| [05-calibration-registry-gate-farmer.md](05-calibration-registry-gate-farmer.md) | Registry claims and band acceptance agree on release status. |
| [06-baseline-recompute-farmer.md](06-baseline-recompute-farmer.md) | Baselines are re-run from committed seeds, not trusted as supplied evidence. |
| [07-rankability-min-sample-farmer.md](07-rankability-min-sample-farmer.md) | Only rankable outcomes enter leaderboards and small samples cannot be published as strong results. |
| [08-scoring-policy-hash-farmer.md](08-scoring-policy-hash-farmer.md) | Scoring identity travels with sealed results and changes when rules change. |
| [09-catalog-provenance-register-farmer.md](09-catalog-provenance-register-farmer.md) | Unsourced or untagged constants cannot reach a published run. |
| [10-release-publication-seam-farmer.md](10-release-publication-seam-farmer.md) | A season report cannot be published without V1-V9 and with thin dominance evidence. |

| [11-nightly-harness-gate-farmer.md](11-nightly-harness-gate-farmer.md) | The seeded nightly artifact is reviewed and can block a release on regression. |
| [12-exploit-metamorphic-coverage-farmer.md](12-exploit-metamorphic-coverage-farmer.md) | Fail-closed coverage assertions stop a release when a required bot or relation is missing. |
| [13-v9-tool-boundary-security-farmer.md](13-v9-tool-boundary-security-farmer.md) | The V9 record comes from real tool-boundary and seed-disclosure checks that can fail a release. |
| [14-performance-budget-gate-farmer.md](14-performance-budget-gate-farmer.md) | Performance budgets compare against a committed baseline and gate rather than emit advisory profiles. |
| [15-evidence-assembly-completeness-farmer.md](15-evidence-assembly-completeness-farmer.md) | An evidence bundle is complete only when every section is present and release paths honor it. |
| [16-errata-rerun-and-retention-farmer.md](16-errata-rerun-and-retention-farmer.md) | A rule change forces a rerun and replacement-only retention bounds published evidence. |
| [17-realism-performance-parity-gate-farmer.md](17-realism-performance-parity-gate-farmer.md) | Realism stays within performance budgets without changing `standard` hashes. |

All results go to `prompt_results/agent-extra-readiness/validity/<scenario>/`.
