# Verification — Cut flowers — repeat-cut bouquet flowers (`cut_flowers`)

Verdict: **Partially functional**. Technical support: `cut_flowers` is fully present in current source (the prompt's absence premise is historical): a 17-id catalog, per-cut Celsius GDD with flowering maturity, four cut windows, a real `harvest` completion that mints bunch lots, florist grades, bushel-refusal guards and nightly vase-life decay. No cooler asset kind or bunch-capacity gate exists.. Economics: Source publishes 12,000 bunch/ac × 650¢/bunch (catalog estimate/low), not the prompt's unnamed reference. Grade haircuts florist_a/b/c/cull = 0/0.08/0.22/0.65 and decay reduce value; no fixed-seed season was run, so profitability is not claimed..

## Method

1. Read the prompt end to end, then read current `lat.md/` design docs and root `README.md`/`CHANGELOG.md` as the implementation map.
2. Adopt the persona and record seed/ruleset/scenario/horizon (below).
3. Re-derive reality from `src/` by direct reads: catalog rows → registry/availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants.
4. Search for live callers of every named helper before calling any mechanic dead.
5. Compare each prior finding in this folder with current source; keep, revise, or mark resolved.
6. Rewrite every deliverable in this folder; change nothing outside it.

## Persona record and evidence classes

- Seed/ruleset/scenario/horizon: `fixed seed not executed (source-only)` / `current working-tree src/ + lat.md/ implementation map` / `agent plants a flower stand and cuts four times at flowering, cooling bunches each night` / `365-day season; second season for cut-counter persistence (not run)`.
- **source-verified**: claim read directly from current `src/` in this pass (primary class for every finding).
- **committed-artifact**: the pre-existing documents in this folder, used only to preserve finding IDs and locate probes; dated, not proof of current behavior.
- **runtime-probed**: none. No minimal fixed-seed public-dispatcher probe was run because no explicit operator authorization was given.
- **historical**: prompt premises that predate current source (e.g., a crop absent when the prompt was authored but present now).

## What was deliberately not run

- `bun test` and the full check chain (explicitly excluded by the prompt).
- Live model provider or full 365-day seasonal simulation; therefore no claim of runtime success, crop profitability, or deterministic seed outcome is made.
- Any change to source, tests, catalog, configuration, prompts, golden/reference artifacts, `lat.md/`, or folders outside the eight assigned deliverable folders.

## Verification notes specific to this entity

- The prompt instructs auditors to record a Critical absence; current source contradicts it — recorded as historical premise, not a source finding.
- No runtime dispatcher probe was run; the four-cut loop is proven only by source trace.

## Source-derived conclusions that do not require runtime

- Catalog membership, constant magnitudes, exported-vs-private helpers, presence/absence of live callers, and guard ordering are decidable from source alone.
- Whether a dispatcher path actually succeeds, whether a fixed seed is profitable, and whether a rejection code is returned at runtime are **not** established here.

## Deliverables rewritten in this pass

- README.md, findings-and-fixes.md, verification.md, and one document per section-3 stage listed in the README index.
