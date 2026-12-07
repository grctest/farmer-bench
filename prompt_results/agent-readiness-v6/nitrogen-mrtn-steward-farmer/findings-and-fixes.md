# Findings and fixes

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## P29-01 (Low) — Design-doc references point at missing files

- Evidence class: source-verified.
- File/symbol: `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` named by the brief but absent from `lat.md/`.
- Why: the "current implementation map" cannot be consulted; the auditor must re-derive from source.
- Exact fix: regenerate the docs or repoint the brief at surviving docs (`tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `architecture.md`).
- Regression scenario (positive): every referenced doc resolves.
- Regression scenario (negative): a missing doc is reported by the doc-link check, not silently skipped.

## Prior leads re-derived (not reproducible)

- **V29-04 (High), MRTN unreachable and credited rate not surfaced: not reproducible.** `get_corn_mrtn_n_rate_band` is a provider-visible, non-placeholder `phase:'*'` entry (`observe.ts:686`); its handler calls `cornMRTNNitrogenBand` (`:715`) and returns the builder's own `rateLbNPerAcre`/`creditedRecommendation` from `authoritativeCreditedNRecommendation` (`:787-841`). The fertilizer work-order builder calls the same function (`registry-work-orders.ts:1484`), so read and write agree.
- **`nitrateCreditDecay` "not wired": contradicted.** It has a production caller at `registry-work-orders.ts:1457`.
- **Credit-band constants:** `SOYBEAN_NITROGEN_CREDIT_BAND` and `ALFALFA_NITROGEN_CREDIT_BANDS` are consumed inside `nutrient-recommendations.ts` (`:648`, `:620-623`); they are wired into the recommendation path.

No Critical/High/Medium code defect was substantiated in the traced MRTN path. Absence of findings is not proof of correctness: runtime was not probed.
