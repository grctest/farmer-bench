# 94 Verification (method & limits)

- **No bash/shell, tests, lint, typecheck, lat check, scripts or providers were run.**
  Tools used: read/glob/grep/lat_locate only; writes only under this folder.
- Runtime behaviour: **NOT re-probed.** No seed was executed; header seed `1` is a recorded
  example identity, not evidence. No claim of dispatcher success is made anywhere.
- Docs read: prompt 94 in full; root `README.md`, `CHANGELOG.md` (flower enterprise entry
  line 7 corroborates source); `lat.md/flowers.md` in full; targeted greps of
  `crops.md`, `marketing-channels.md`, `scoring.md` (overflow — partial), `land-water.md`,
  `spatial-*.md`, `catalog-domains.md`, `tools.md`. §1-named `lat.md/agent-readiness.md`,
  `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` do **not** exist
  directly under `lat.md/` (glob-verified). `lat_locate` returned no matches for all queries
  (index unavailable); direct reads used instead, per prompt §1 fallback.
- Source traces grep-verified (symbol → live caller): registry/dispatcher
  (`registry.ts:584,745,771,837`; `dispatcher.ts:967,1362-1363`; `tool-validation.ts:106`),
  transplants, protected/greenhouse Night (`automation.ts:803`, `labor-system.ts:841`),
  irrigation/fertigation booking, pollination (`agronomy.ts:1293`,
  `crop-completion-harvest.ts:1187`), flower grading/cooler/contract gates, `settleDueCollections`
  (`marketing-contracts.ts:970`), NAV (`nav.ts:78` → `scoring.ts:1652`).
- Arithmetic labelled source-derived only (capital/energy/ceiling in stage 8); it proves
  magnitudes, not profitability.
- Unverified at runtime (needs an authorized fixed-seed dispatcher probe): end-to-end
  365-day completion, HI-B notice absence in live observation, second-cycle behavior.
