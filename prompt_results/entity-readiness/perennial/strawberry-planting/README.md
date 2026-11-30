# FarmBench individual-entity audit — Strawberry planting block (`strawberry`)

Full rewrite against current source (HEAD `b170effb`; `perennial-blocks.ts` mtime 2026-11-28 18:46). Every claimed gap was re-derived from `src/`; resolved items excluded from the open count.

| Field | Value | Evidence class |
|---|---|---|
| Entity | `strawberry` — 400 chill, dormant 340–60, thin 90–150, bearing 1y, biennial 0.05, target load 75%, 600,000¢/ac, 12,000¢/ac prune, 18,000¢/ac thin, 14,000 lb/ac @110¢ (`perennial-blocks.ts:106-121`) | source-verified |
| Seed / ruleset / opening | 1001 / `standard` / canonical `buildStartingState` | analytical frame, not runtime |
| Horizon | 365 days / 1 crop year (second year by source arithmetic only) | source-verified |
| Runtime | **not re-probed** — no dispatcher probe, `bun test`, check chain or live provider | not re-probed |

Persona (analytical): seed 1001, ruleset `standard`, canonical opening, 365-day horizon + source-arithmetic second year. **source-verified** = direct read of current `src/`; **committed-artifact** = dated `lat.md/`/`CHANGELOG.md` claim, not proof of today's behaviour; **runtime-probed = none**. A helper with no live caller is **not** an implemented loop.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: partially functional** — identity, establishment, paid care, in-year bearing, grading, sale, NAV and removal are wired once; the provisional band remains a marker, not a settlement haircut.
- **Economic viability: not verifiable (source-only)** — a one-year gate permits an in-year lot, but `FAST_BEARING_PERENNIAL_PROVISIONAL` (`:129-136`) marks the yield/price band unverified; no calibrated profitability figure is claimed.

Findings (renewed 2026-11-30): 2 open — `FAST_BEARING_PERENNIAL_PROVISIONAL` is a marker only with no calibrated haircut; the NAV stand basis differs from `removeBlock` salvage. Economics are source-only.

## Documents

Stages 1–12 (`stage-01-identity-catalog-discovery.md` … `stage-12-profit-invariants-repeatability.md`), `findings-and-fixes.md`, `verification.md`. Each stage carries an evidence matrix, complete trace and runtime-probe status.

## Resolved / now-fixed items

- **ST-F1:** advisory `record_block_yield` score validated to finite 0–1 at the tool boundary (`tools/registry/perennial-blocks.ts:407-418`); engine clamps at `perennial-blocks.ts:453` — **source-verified**.
- **ST-F2:** tool description corrected to 'no age adjustment' (`tools/registry/perennial-blocks.ts:442`) and `removeBlock:668` credits structure resale — **source-verified**; stale note survives only in a design doc (ST-05).
- **ST-F3:** provisional tag carried from harvest (`:514-527`) through sale result (`:637-642`) and published in `get_perennial_profiles` (`tools/registry/perennial-blocks.ts:499-501`) — **source-verified**; only the economic haircut remains open.
- **ST-F4:** `crop_id` alias handled (`:203`) and owner-hour gap disclosed (`:89-107`) — **source-verified**.

Source-first: non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md` read before re-deriving findings; prior packs preserved IDs only.

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** `FAST_BEARING_PERENNIAL_PROVISIONAL` is a marker only with no calibrated haircut; the NAV stand basis differs from `removeBlock` salvage. Economics are source-only.
- **Resolved since prior audit:** 4 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 2 finding group(s): ST-01; CH-06 family.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
