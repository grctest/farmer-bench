# Postharvest lines (`wash_pack / hydro_cooler / forced_air_cooler / grader_sizer`) — re-run against current source

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — four priced, NAV-bearing, bounded, dated, spoiling and observed lines are built and processed by live tools; four source-verified gaps remain (unposted premium, fixed non-flower grade, no duplicate-batch guard, authority drift). |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe was authorized; all economics are source-derived arithmetic only. |

Source-only re-run against current `src/farmbench` and `lat.md` (no `bun test`, no full check chain, no live provider, no dispatcher probe — no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario; seed **7**, horizon 365 days, recorded for documentation only. Runtime behavior is **not re-probed**.
Evidence labels: **source-verified** = direct read of current source; **committed-artifact** = checked-in dated doc/test, not proof of today's runtime; **runtime-probed** = none in this pack; **historical** = prior audit material, used only to identify now-fixed items. A source-only audit can establish a defect or an impossibility; it never claims dispatcher success.

## Entity and bounds (source-verified)

`POSTHARVEST_LINES` (`engine/postharvest.ts:36-93`) loads `wash_pack` (1,200,000¢/4,000kg), `hydro_cooler` (900,000¢/6,000kg), `forced_air_cooler` (700,000¢/5,000kg), `grader_sizer` (500,000¢/8,000kg), plus `flower_grading`. `MAX_POSTHARVEST_LINES = 8` (`:129`) bounds owned lines; `MAX_PROCESSING_LINES = 6` is the separate value-added cap. `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` (`:137`) is the `processedKg` day-key **age window**, not shelf life; dated shelf life is `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` (`:155`); `POSTHARVEST_MAX_RETAINED_DAY_KEYS = 3` (`:146`) keeps the map inside the invariant.

## Current findings (count: 4)

| ID | Sev | Summary |
|---|---|---|
| PH-01 | High | Packhouse premium capitalized into graded-lot value with no balancing ledger entry |
| PH-02 | Medium | Non-flower raw quality never feeds the stamped grade (fixed `A`) |
| PH-03 | Medium | No duplicate-batch rejection on a second pass over a live raw lot |
| PH-04 | Low | Prompt's build/price authority is stale (`buildProcessingLine` / per-grade ¢/kg) |

All findings are `source-verified`; none is `runtime-probed`.

## Now-fixed / resolved items (verified against current source)

- **Night spoilage**: both `advanceProcessingNight` (`labor-system.ts:691`) and `advancePostharvestNight` (`labor-system.ts:692`) have live callers; the prompt's single-helper premise is resolved.
- **Eight-line cap**: `MAX_POSTHARVEST_LINES = 8` is distinct from `MAX_PROCESSING_LINES = 6`; both guards precede their ledger writes (`postharvest.ts:332-345`, `value-added-processing.ts:522-529`).
- **Status**: `get_postharvest_status` discloses remaining capacity and graded-lot age (`tools/registry/crop-animal-expansion.ts:129-186`).
- **Caller-proof pricing**: both sale outlets call the engine price/gates and echo caller price keys as ignored (`market-channels.ts:691-699`, `markets.ts:704-706`).
- **NEW helper is dead**: `processValueAddedBatch(packaged=true)` now offers a 7-day shelf-life bonus and packaging cost (`value-added-processing.ts:284-285,590,674-677,726-732`), but the only tool caller passes four arguments, so the bonus is never reachable (logged in the processing-line packs as VF4; not re-counted here).

## Stage index

| Stage | File | Bottom line |
|---|---|---|
| 1 | `stage-01-identity-and-line-profile.md` | PASS |
| 2 | `stage-02-build-and-capital.md` | PASS |
| 3 | `stage-03-batch-processing-and-lot-minting.md` | PARTIAL (PH-01) |
| 4 | `stage-04-shelf-life-and-spoilage.md` | PASS |
| 5 | `stage-05-sale-gate-and-price-authority.md` | PARTIAL (PH-04) |
| 6 | `stage-06-postharvest-interaction.md` | PARTIAL (PH-02) |
| 7 | `stage-07-observation-and-alerts.md` | PASS |
| 8 | `stage-08-failure-modes-and-recovery.md` | PARTIAL (PH-03) |
| 9 | `stage-09-profit-invariants-and-repeatability.md` | NOT VERIFIABLE |

Supporting: `findings-and-fixes.md`, `verification.md`. No source, test, catalog, config, `lat.md/`, prompt or golden artifact was modified; only this folder was rewritten.

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** Packaged shelf-life bonus unreachable from its tool (VF4); economics not verified by runtime probe.
- **Resolved since prior audit:** 4 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 1 finding group(s): VF4.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
