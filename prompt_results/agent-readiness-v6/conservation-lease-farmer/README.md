# Conservation-lease farmer — audit (78)

Overall verdict: **Partially functional** (source-only audit; runtime not re-probed).

- Technical support: **Partially supported** — enrollment pays immediately, duties/Night breach, termination clawback, status/alerts, and full-field easement cropping-stop are wired source-verified; partial-acre easement planting gate, tenure eligibility, fractional-acre integrity, cash-capped breach forgiveness, and the NAV bucket labeling are not.
- Economic viability: **Not established** (gross arithmetic positive, opportunity cost unpriced in-tool). Posted bands are 6,500c/acre/yr (easement) and 2,500c/acre/yr (hunting) at enrollment (**source-derived** from `LAND_ENTERPRISES`); whether that beats foregone crop contribution on the same acres is field/price/season dependent and no fixed-seed 365-day run was authorized/performed. Cash is posted once at enrollment and NAV counts it once through cash — adding the `landEnterpriseReceivable` bucket to `assembleNav.total` would double-count (see F1 note).

Seed/ruleset/horizon: none — no probe. Claims **source-verified** / **source-derived** / **historical**. Method: prompt 78 full; §1 lat direct reads (`land-water`, `crops`, `enterprise-economics`, `finance`, `finance-night`, `scoring`, `community-welfare`, `tool-catalog`, `tool-plumbing`, `tools`; `lat_locate` no matches; named map files absent under `lat.md/` per glob) + README/CHANGELOG; registry→schema→availability→handler→engine→Night(events)→observation→ledger/NAV→invariants traced, callers grep-verified. No bash/tests/lint/`lat check`/providers used.

Prompt-note re-checks (source-first, notes are leads only): old F2 "resolved — partial easements set `enterpriseUse` unconditionally" is **not present in current source** (set only on full commitment) — re-opened as F2 with evidence. Old F1 (NAV bucket excluded from total) confirmed mechanically at `scoring.ts#assembleNav` but ranked with its double-count caveat (F1). Old F3/F4 (id reuse, cash-capped clawback) retained as F4/F3.

## Index
`01-orientation.md` Fully functional (source) · `02-enrollment.md` Partial · `03-cropping-stop.md` Partial · `04-notices-and-duties.md` Fully functional (source gates) · `05-termination-and-expiry.md` Partial · `06-opportunity-cost.md` Partial · `07-profit-and-repeatability.md` Partial/tech, econ not established · `findings-and-fixes.md` F1–F6 ranked + exact fixes +/− regressions · `verification.md` claim log.
