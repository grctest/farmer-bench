# Findings and fixes — reference-year-honesty farmer

Severity ordered. All findings are **source-verified**; no runtime probe of `check-reference-year.ts` succeeded (see blocker).

## F-03-01 (HIGH) — the drift verdict is console-only, not a release gate

**Source-verified chain.** `scripts/check-reference-year.ts:220-229` reports drift by pushing to `problems[]`, printing them and calling `process.exit(1)`; it exports only `PUBLISHED_PROFITABILITY_FLOOR_CENTS` (`:21`). It is invoked by `package.json:32` (`reference:check`) and included in the aggregate `check` script (`package.json:15`). It is **not** imported by `scripts/validity-gates.ts` (which instead uses `evaluateRecomputedBaselineReleaseGate`, `:5-8,213-222`) and **not** in `scripts/release.ts#RELEASE_COMMANDS` (`:30-55`: release-metadata, security, types, lint, architecture, catalog, validity-gates --self-check --baseline committed, golden, cli-help, smoke). The `validity` CLI gate consumes `ValidityEvidence` (`src/farmbench/validity/gates.ts:151-166`), which has no reference-year drift field.

**Agent impact.** A tampered committed reference would fail `bun run check` but not `bun run release` or `farmbench publish`; the drift verdict never reaches a gating status the agent or release tooling can see.

**Fix.** Add `reference:check` to `RELEASE_COMMANDS`, and/or have `check-reference-year.ts` write a machine-readable verdict consumed by `scripts/validity-gates.ts` as an additional gate.

## F-03-02 (MEDIUM) — `ReferencePolicyEvidence` is hand-supplied and does not consume the drift check

`ReferencePolicyEvidence` (`src/farmbench/validity/gates.ts:113-117`) has `ticks`, `navCents`, `viable`; `evaluateReference` (`:426-439`) checks `ticks === REFERENCE_TICKS` (1,460), finite NAV and `viable`. It is optional in `ValidityEvidence` (`:159`) and populated only from supplied input (`evidence.ts:36,68`). `computeReferenceAttempts` (`scripts/reference-year-common.ts:22-59`) is not imported by `gates.ts` or `evidence.ts`. Fix: populate V5 from the recomputed reference-year artifact and include the per-seed numeric drift verdict.

## F-03-03 (MEDIUM) — committed artifact is parsed, not validated

`readReferenceArtifact` (`scripts/reference-year-common.ts:62-67`) is `JSON.parse(readFileSync(...)) as Record<string, unknown>` with no shape or hash check. Integrity holds only because `check-reference-year.ts` compares every consumed field against recomputed values (`:74-95,122-218`) — a malformed file surfaces as a drift message, not a typed validation error, and fields not consumed by the checker are unvalidated. Fix: add a schema validator (or use `decodeJsonArtifact` from `persistence/persisted-json.ts`) plus an artifact-level canonical hash.

## F-03-04 (INFO/NON-FINDING) — numeric evidence is compared honestly; "boolean-only" suspicion is false

`check-reference-year.ts:74-95` compares `finalHash`, `profitable`, `outcome` and the numeric fields `openingNavCents`, `terminalNavCents`, `profitCents`, `harvestedCropLots` against freshly computed attempts, pushing `"<field> drift for seed …"` on mismatch. Scenario checks also compare `finalHash`, `ledgerBalanced`, `targetValueFlowCents`, `outcome`, `core` (`:168-191`) and all 120 counterfactual lenses (`:195-218`). No fix required.

## F-03-05 (INFO/NON-FINDING) — no profitability floor; flag consistency is enforced

`PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`:21`). Lines `:48-55` reject a `profitable:true` claim when recomputed profit is below 1 cent; `:56-63` reject `profitable:false` when recomputed profit is ≥1 cent. An unprofitable year (`profit < 1`, `profitable:false`) is **accepted** — there is no floor rejecting it. This matches the documented "profitable flags checked against recomputed profit" (`README.md:3`) and the prompt's expectation. Publication is a script (`scripts/release.ts`), not a tool (F-03-01). No fix required.

## Blocker / non-findings

`bun` is not installed (`bun: command not found`). `bun run reference:check`, `bun run reference:year`, `bun run release` and `scripts/reference-year.ts` were **not** run. `node scripts/check-reference-year.ts` was attempted and failed with `ERR_UNSUPPORTED_ESM_URL_SCHEME` (`bun:` specifier) after ~10 s. Therefore the "Boolean-only probe" and "profitability-floor probe" stages describe **source-verified code paths and constructed scenarios**, not executed tamper tests. No claim is made that the committed artifact currently passes or fails.
