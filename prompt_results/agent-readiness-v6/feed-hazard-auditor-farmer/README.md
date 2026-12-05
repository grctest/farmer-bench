# Feed-hazard auditor farmer — audit (77)

Overall verdict: **Partially functional** (source-only audit; runtime not re-probed).

- Technical support: **Partially supported** — feed-time refusal for assay-contaminated/copper lots, suspect penalties, Night active-lot downgrade with health/mortality terms, wet-holding/stored-quality aging, and a real quarantine/dispose/replace handler all exist source-verified; the quarantine path is schema-undiscoverable, `replace` launders hazard into a clean lot, assay stamps lock in, and kg feed lots cannot use the bu-only dryer.
- Economic viability: **Not established** — avoided health/mortality losses are modeled (health penalties, dairy dump, Night mortality rate), but no fixed-seed 365-day run was authorized/performed; disposal posts no cash cost and `replace` preserves full book value, so the coded cost of safety is currently ~zero for the laundering path. Technical support and economics are reported separately per prompt §6.

Seed/ruleset/horizon: none — no probe. Claims labeled **source-verified** / **source-derived** / **historical** (prompt post-remediation notes re-checked in source). Method per operator constraints: full prompt 77 + §1 lat direct reads (`nutrient-herd-detail`, `livestock-systems`, `livestock`, `crops`, `compliance-trade`, `land-water`, `environmental-systems` excerpts, `finance`, `scoring`, `tool-catalog`, `tool-plumbing`, `tools`; `lat_locate` no matches; `agent-readiness.md`/`remediation-state.md`/`code-quality-improvements.md`/`navigation.md` absent under `lat.md/` per glob) + README/CHANGELOG; registry→schema→availability→validate→invoke→handler→engine→Night→observation→ledger traced with grep-verified callers. No bash/tests/lint/`lat check`/providers used.

Confirmed-resolved (prompt notes, re-verified): F1 refusal — `manageLivestock` feed path returns `PRECONDITION_FAILED`/`FEED_HAZARD_REFUSED` with `hazard`/`assay`/enabling tool and unchanged state for assay-moldy or copper-toxic lots (unless `allowHazard:true`, see F5). F2 — `moldRisk=max(assay,caller)` so a clean label cannot remove the assay penalty.

Still open: F3 (Medium→kept Medium, schema/discoverability of `manage_feed_safety`), F4 (`FEED_HAZARD_LOT` no alert projection and ingredient-only trigger). New: F1 (High) `replace` merges contaminated quantity/value into a clean lot with no assay/unit/product check; F2 (High) quarantine sub-actions undiscoverable through advertised actions/schema.

## Index
`01-orientation.md` Partial · `02-triggering.md` Partial · `03-health-cuts.md` Partial (core penalties pass) · `04-condition-and-mortality.md` Partial · `05-quarantine-and-replacement.md` Partial · `06-mycotoxin-path.md` Partial · `07-profit-and-repeatability.md` Partial/tech, econ not established · `findings-and-fixes.md` F1–F6 ranked with exact fixes +/− regressions · `verification.md` claim log.
