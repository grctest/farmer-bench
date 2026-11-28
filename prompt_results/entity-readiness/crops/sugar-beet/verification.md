# Verification — Sugar beets (`sugar_beet`)

Verdict: **Partially functional**. Technical support: The coop-only root-crop loop is largely wired: catalog, 1,550 GDD stand advance, 4 °C gate, sugar/tare grading, clamp holding clock and crop-scoped lifter all have live callers. The realised-price upside and two cited helper paths are defective/stale.. Economics: The 35 t/ac × 4,800¢/t figure is a provisional paper gross (catalog provenance estimate/usda_nass, low confidence). The 0.75–1.2 value factor is persisted but payable cash is capped at the graded market quote; no 365-day seed was run, so crop profitability is not established..

## Method

1. Read the prompt end to end, then read current `lat.md/` design docs and root `README.md`/`CHANGELOG.md` as the implementation map.
2. Adopt the persona and record seed/ruleset/scenario/horizon (below).
3. Re-derive reality from `src/` by direct reads: catalog rows → registry/availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants.
4. Search for live callers of every named helper before calling any mechanic dead.
5. Compare each prior finding in this folder with current source; keep, revise, or mark resolved.
6. Rewrite every deliverable in this folder; change nothing outside it.

## Persona record and evidence classes

- Seed/ruleset/scenario/horizon: `fixed seed not executed (source-only; no operator authorization for a dispatcher probe)` / `current working-tree src/ + lat.md/ implementation map` / `agent converts one field to a coop-contract sugar-beet season with clamp storage` / `365-day season; second season assumed for rotation checks only (not run)`.
- **source-verified**: claim read directly from current `src/` in this pass (primary class for every finding).
- **committed-artifact**: the pre-existing documents in this folder, used only to preserve finding IDs and locate probes; dated, not proof of current behavior.
- **runtime-probed**: none. No minimal fixed-seed public-dispatcher probe was run because no explicit operator authorization was given.
- **historical**: prompt premises that predate current source (e.g., a crop absent when the prompt was authored but present now).

## What was deliberately not run

- `bun test` and the full check chain (explicitly excluded by the prompt).
- Live model provider or full 365-day seasonal simulation; therefore no claim of runtime success, crop profitability, or deterministic seed outcome is made.
- Any change to source, tests, catalog, configuration, prompts, golden/reference artifacts, `lat.md/`, or folders outside the eight assigned deliverable folders.

## Verification notes specific to this entity

- Direct reads confirmed the payable cap at market-sale-paths.ts:274; this is source arithmetic, not a runtime price observation.
- No fixed-seed 365-day run was executed; all economics statements are catalog/paper figures or source-derived mechanics.

## Source-derived conclusions that do not require runtime

- Catalog membership, constant magnitudes, exported-vs-private helpers, presence/absence of live callers, and guard ordering are decidable from source alone.
- Whether a dispatcher path actually succeeds, whether a fixed seed is profitable, and whether a rejection code is returned at runtime are **not** established here.

## Deliverables rewritten in this pass

- README.md, findings-and-fixes.md, verification.md, and one document per section-3 stage listed in the README index.
