# Verification — Ornamental/sunflower cut flowers (`sunflower_flowers`)

Verdict: **Partially functional**. Technical support: `sunflower_flowers` is a distinct 17th catalog id with bunch units, 3 cut windows, fs25_boosted pollination and a live bloom-stage cut gate. No oilseed bushel/test-weight/self-heating alias was found (correct). The shared Sclerotinia seam is now wired. No cooler asset or bunch-capacity gate exists.. Economics: Source publishes 5,400 bunch/ac × 900¢/bunch, not an oilseed 25¢/lb or bushel price. Pollination response reaches bloom/stem quality; no fixed-seed run was executed..

## Method

1. Read the prompt end to end, then read current `lat.md/` design docs and root `README.md`/`CHANGELOG.md` as the implementation map.
2. Adopt the persona and record seed/ruleset/scenario/horizon (below).
3. Re-derive reality from `src/` by direct reads: catalog rows → registry/availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants.
4. Search for live callers of every named helper before calling any mechanic dead.
5. Compare each prior finding in this folder with current source; keep, revise, or mark resolved.
6. Rewrite every deliverable in this folder; change nothing outside it.

## Persona record and evidence classes

- Seed/ruleset/scenario/horizon: `fixed seed not executed (source-only)` / `current working-tree src/ + lat.md/ implementation map` / `agent plants an ornamental block, books a hive at bloom, cuts stems in 3 windows and holds them cool` / `365-day season; second season for Sclerotinia carry-over (not run)`.
- **source-verified**: claim read directly from current `src/` in this pass (primary class for every finding).
- **committed-artifact**: the pre-existing documents in this folder, used only to preserve finding IDs and locate probes; dated, not proof of current behavior.
- **runtime-probed**: none. No minimal fixed-seed public-dispatcher probe was run because no explicit operator authorization was given.
- **historical**: prompt premises that predate current source (e.g., a crop absent when the prompt was authored but present now).

## What was deliberately not run

- `bun test` and the full check chain (explicitly excluded by the prompt).
- Live model provider or full 365-day seasonal simulation; therefore no claim of runtime success, crop profitability, or deterministic seed outcome is made.
- Any change to source, tests, catalog, configuration, prompts, golden/reference artifacts, `lat.md/`, or folders outside the eight assigned deliverable folders.

## Verification notes specific to this entity

- The prompt instructs auditors to record a Critical absence and to verify a missing Sclerotinia group; both are resolved in current source.
- No alias into oilseed bushel/test-weight/self-heating logic was found; this is a verified non-finding.

## Source-derived conclusions that do not require runtime

- Catalog membership, constant magnitudes, exported-vs-private helpers, presence/absence of live callers, and guard ordering are decidable from source alone.
- Whether a dispatcher path actually succeeds, whether a fixed seed is profitable, and whether a rejection code is returned at runtime are **not** established here.

## Deliverables rewritten in this pass

- README.md, findings-and-fixes.md, verification.md, and one document per section-3 stage listed in the README index.
