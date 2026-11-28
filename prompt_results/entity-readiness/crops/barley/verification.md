# Verification record: Barley (spring type) (`barley`)

**Verdict**: Partially functional. **Technical support**: Partially functional — N-driven protein/malting grading is live and observable, but a 3 C shared spring-grain gate and straw other-income timing remain.  **Economic result**: Not verifiable — no fixed-seed probe; 95 bu/ac x 450¢/bu and the malting premium are references, not realised profit.

## What was done

- Read the cited non-test `lat.md/*.md` implementation-map docs plus root `README.md`/`CHANGELOG.md`; `plans/` and `deferred/` were not used for current status.
- Read current source directly (catalog JSON, `catalog/`, `engine/`, `tools/`, `core/`, `state/`) and searched every named helper for a live production caller.
- Recomputed identity, seed population, GDD, window/final day, moisture/test-weight bands and specialty-programme resolution from source.
- Rechecked every finding from the prior audit folder against today's source; reclassified items whose defect has since been fixed as now-fixed rather than current.

## What was NOT done

- No `bun test`, full check chain, live model provider, or fixed-seed public-dispatcher probe (no explicit operator authorisation).
- No claim of runtime success and no profitability measurement; every runtime-dependent claim is **not re-probed**.

## Evidence labels used

| Label | Used for |
|---|---|
| source-verified | current source symbols, constants, callers and catalog data read directly |
| committed-artifact | catalog yield/price reference values (dated illustration, not realised revenue) |
| historical | prior audit or plan text not used to establish current status |
| runtime-probed | none in this audit (all such rows marked NOT RUN) |

## Reproducibility

- Persona recorded in `README.md`: Fixed seed `farmbench-crop-audit-barley`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.
- To convert a `not re-probed` item to runtime-probed, run an authorised fixed-seed dispatcher playthrough and assert the exact code/state deltas in each finding's regression scenarios.
