# 109 — NPC-competitor benchmark farmer (audit)

- Persona/horizon: seed `109` (proposed-regression seed only), single baseline ruleset (README: no `--ruleset`; former realism_v1 folded in), standard catalog opening, 365-day horizon primary, multi-year noted where relevant. Competitors are scripted actors with no live farm-state access (source-verified, `engine/competitor-arena.ts:1-7`).
- Runtime: **not re-probed** (operator HARD constraint; prompt §2 probe requires explicit authorization). Every material claim is **source-verified** unless labelled source-derived arithmetic. No tests/lint/checks run; no source/tests/catalogs/lat.md/prompts modified.
- Lat read (prompt §1): `README.md`, `CHANGELOG.md`, and present direct `lat.md/*.md` focus files (`events-markets.md`, `scoring.md`, `marketing-channels.md`, `runner-internals.md`, `information-programs.md`, `precision-agronomy.md`, `tool-catalog.md`); named `agent-readiness.md`/`remediation-state.md`/`code-quality-improvements.md`/`navigation.md` do not exist under `lat.md/` (glob-verified absent).

## Verdict (separate)

- **Technical: PARTIAL.** Opening/tick/reporting/elevator-gate are live; contractor contention and shared-basis effects are readout-only (F109-01, F109-05).
- **Economic: NOT PROVEN / adverse as benchmarked.** Absolute-NAV rank vs much larger NPC opening NAVs, NPC compounding of roughly 20–34 bps/day (source-derived arithmetic from `advanceCompetitorArenaState`), and a saturated 5,000 bu/day NPC elevator booking (catalog pct sum 120%) make "beat published NAV" structurally hard regardless of play.

## Index

- `stage-1-opening.md` — Opening
- `stage-2-tick.md` — Tick
- `stage-3-contention.md` — Contention
- `stage-4-choice.md` — Choice / routing around contention
- `stage-5-reporting.md` — Reporting
- `findings-and-fixes.md` — ranked findings F109-01…(exact fixes + proposed +/- regressions)
- `verification.md` — grep/symbol callers, not-run list, claim labels

Prompt's pre-resolved items (live tick, elevator gate, rank out of official score) were re-verified, not re-reported as open. Prompt still-open F109-02 (two `DAILY_RETURN_BPS` tables) is **source-verified resolved** — see findings.
