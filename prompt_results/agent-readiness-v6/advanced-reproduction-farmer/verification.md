# Verification — advanced reproduction (prompt 70)

Method: source-first audit. **No bash/shell, no tests, no lint/typecheck, no
`lat check`, no scripts, no live provider, no dispatcher probe** were run.
Tools used: read/glob/grep/lat_locate only. Runtime behaviour is therefore
"labelled, not re-probed" everywhere below; arithmetic claims (day-82/218
cut-offs) are source-derived impossibilities, not runtime successes.

## Documents read
- Prompt 70 in full; root `README.md`, `CHANGELOG.md`.
- `lat.md/` §1 list: read in depth `livestock-systems.md` (Advanced
  reproduction l.173, Genetics and breeding l.9, Nutrition l.51),
  `livestock.md` (Herds, Detail levels, Dairy), `finance.md` (Ledger),
  `tool-domains.md` (Registry groups, Schema fallbacks, Argument
  normalization), `invariants.md`, `scoring.md`; heading-inventoried the
  remaining direct `lat.md/*.md` files via grep. `lat_locate` returned no
  matches for all queries tried, so direct reads were used.
- `lat.md/agent-readiness.md`, `remediation-state.md`,
  `code-quality-improvements.md`, `navigation.md` **do not exist** in this
  checkout (glob + heading inventory) — prompt §1 references are stale
  (Low doc drift, recorded here, not a persona finding).

## Source verified (symbol → current owner)
- Registry/dispatch: `advancedReproductionToolEntries`, `TOOL_REGISTRY`,
  `availableToolsForState`, `exportToolSchemas`, `fallbackArgKeysFor`,
  `TOOL_ARG_ALIASES`/`normalizeToolArgKeys`, `validateToolArgs`, `invokeToolCore`.
- Engine: `SYNC_PROTOCOLS`, `breedable`, `isBreedingReady`,
  `scheduleSyncProtocol`, `advanceReproductionNight`, `transferEmbryo`,
  `advancedReproductionAlerts`, `pay`; `conceptionProbability`,
  `SEMEN_CONCEPTION`, `syncProtocolConception`, `syncProtocolSireSelection`;
  Night caller `runNightDomainPasses` in `labor-system.ts`;
  `advanceHerdGestation`, `BREEDING_WINDOWS`, `recordHerdBirth` caller in
  `livestock-tick.ts`; `livestockNavValueCents`; invariants-extra repro block.
- Prompt-resolved items confirmed at current owners: ET unique id; sync
  `aiDay` rollover. Prompt-stale item re-scoped: AR-02 → copy + ET forecast.

## Not verified / not run
- No fixed-seed dispatcher run: booking→Night resolution→calving at runtime,
  schema acceptance of alias calls through a real provider, and 365-day
  terminal scoring are **not runtime-probed**.
- Generated fallback JSON (`input-schema-fallbacks.json`) is minified onto
  lines too long for the read/grep tools; alias membership was verified via
  `TOOL_ARG_KEYS_BY_NAME` construction + `REPRODUCTION_ID_ARG_KEYS` instead.
- Tests cataloguing this surface were not read (audit scope: source-first;
  prompt forbids relying on prior reports for current status).

Seed/ruleset/horizon recorded for any future probe: `--seed 1`, single
`realism_v1` baseline (README rulesets), individual detail default, 365 days.
