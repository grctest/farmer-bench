# Step 4 — Leading paragraphs

Every section in `lat.md/` must open with a one-sentence overview of at most 250 characters (excluding `[[wiki link]]` content) before any child heading. This is enforced by the graph validator, so the check is mechanical rather than a judgment call.

## Result (source-verified)

`./node_modules/.bin/lat check` → **All checks passed in 29.7s** (exit 0). The validator covers the non-test `lat.md/` corpus read for this audit, including the graph index, navigation, architecture, public API, api-barrels and testing docs. No missing leading paragraph and no over-length overview was reported.

Sampled leading paragraphs (all single-sentence and short): `lat.md/lat.md:3` "This directory defines the high-level concepts…"; `lat.md/navigation.md:3` "Start here when changing a subsystem…"; `lat.md/architecture.md:3` "FarmBench layers deterministic simulation…"; `lat.md/testing.md:3` "Tests protect determinism, scoring comparability…".

## Proposed new sections

None (see [step-2-section-coverage.md](step-2-section-coverage.md)); therefore no new leading paragraph is needed. If a future implementation pass adds one, it must include a ≤250-character overview before any child heading and a `// @lat:` reference from the owning source symbol.

## Note on the tool discrepancy

The dedicated `lat_check` tool in this session reported `Check failed` with no diagnostic detail, while the repository's own `node_modules/.bin/lat check` reported success. The CLI result is recorded as the authoritative evidence because it is the same command the project's validation contract names; the discrepancy is logged in [verification.md](verification.md) rather than resolved by editing docs.
