# FarmBench individual-entity audit — Cherry orchard block (`cherry`)

Full rewrite against current source (HEAD `b170effb`; `perennial-blocks.ts` mtime 2026-11-28 18:46). Every claimed gap was re-derived from `src/`; resolved items are listed below and excluded from the open count.

| Field | Value | Evidence class |
|---|---|---|
| Entity | `cherry` — 1000 chill, dormant 355–65, thin 105–165, bearing 5y, biennial 0.1, target load 68%, 2,000,000¢/ac, 10,000 lb/ac @90¢ (`perennial-blocks.ts:85-100`) | source-verified |
| Seed / ruleset / opening | 1001 / `standard` / canonical `buildStartingState` | analytical frame, not runtime |
| Horizon | 365 days / 1 crop year (second year by source arithmetic only) | source-verified |
| Runtime | **not re-probed** — no dispatcher probe, `bun test`, check chain or live provider | not re-probed |

Persona (analytical): seed 1001, ruleset `standard`, canonical opening, 365-day horizon + source-arithmetic second year. Evidence **source-verified** = direct read of current `src/`; **committed-artifact** = dated `lat.md/`/`CHANGELOG.md` claim, not proof of today's behaviour; **runtime-probed = none**. A helper with no live caller is **not** an implemented loop.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: partially functional** — identity, catalog exclusion, paid care, age gate, grading, catalog-independent sale, NAV and removal are wired once and caller-proof; open findings below remain.
- **Economic viability: not verifiable (source-only)** — five-year bearing gate (`:92,476-477`) makes an in-horizon cherry sale impossible; a single run can only report a capital/NAV play.

Findings (renewed 2026-11-30): 2 open — `PERENNIAL_PROFILES.cherry.bearingAgeYears = 5` blocks in-year fruit income; `computeNav` stand basis differs from `removeBlock` structure-resale credit. Economics are source-only.

## Documents

Stages 1–12 (`stage-01-identity-catalog-discovery.md` … `stage-12-profit-invariants-repeatability.md`), plus `findings-and-fixes.md` and `verification.md`. Each stage carries an evidence matrix, complete trace and runtime-probe status.

## Resolved / now-fixed items

- **CH-F1:** advisory `record_block_yield` score validated to finite 0–1 at the tool boundary (`tools/registry/perennial-blocks.ts:407-418`); engine also clamps (`perennial-blocks.ts:453`) — **source-verified**.
- **CH-F2:** tool description no longer claims age-based salvage: `remove_perennial_block` says 'no age adjustment' (`tools/registry/perennial-blocks.ts:442`) and `removeBlock:668` credits `structure.resaleValueCents` — **source-verified**; only a stale `lat.md/plan-prompts.md` note remains (CH-05).
- **CH-F3:** block age/load/next-tool are live in field status (`perennial-blocks.ts#perennialBlockView:754-790`; `observe-views.ts:2666`) — **source-verified**.

Source-first: non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md` read before findings were re-derived; prior packs preserved IDs only.

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** `PERENNIAL_PROFILES.cherry.bearingAgeYears = 5` blocks in-year fruit income; `computeNav` stand basis differs from `removeBlock` structure-resale credit. Economics are source-only.
- **Resolved since prior audit:** 4 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 2 finding group(s): CH-01; CH-06.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
