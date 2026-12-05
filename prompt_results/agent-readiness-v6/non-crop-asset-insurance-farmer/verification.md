# 115 Verification

Method: read-only audit. No bash/shell, tests, lint, typecheck, `lat check`, scripts
or providers were run (operator hard constraint; this overrides the AGENTS.md
post-task `lat check`/update steps for this audit, and source/tests/catalogs/lat.md
were not modified). Runtime behaviour is **not re-probed**; claims are labelled
source-verified / historical (prompt notes) accordingly.

## §1 documents read
`README.md`, `CHANGELOG.md`, plus the §1 focus files read in full:
`lat.md/information-programs.md` (#Insurance, #Insolvency and support),
`lat.md/enterprise-economics.md` (#Upkeep, insurance, and lending),
`lat.md/finance.md` (#Night settlement, #Obligations tax and bankruptcy),
`lat.md/events-markets.md` (#Events), `lat.md/community-welfare.md`
(#Counterparty reputation), `lat.md/machinery-labor.md`, `lat.md/scoring.md`.
§1-listed map files `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`,
`lat.md/code-quality-improvements.md`, `lat.md/navigation.md` do **not exist** under
`lat.md/` (glob-verified: only `agent-memory.md`, `tool-catalog.md`, `tool-plumbing.md`,
`tools.md`, `tool-domains.md` of that family); `lat_locate` returned no sections for
the §1 headings, so direct reads were used. All other `lat.md/*.md` files were listed
by glob (58 files) as the §1 inventory.

## Trace chain verified (registry → … → NAV)
`TOOL_REGISTRY` (`tools/registry.ts:172` spreads `insuranceToolEntries`) →
`providerVisibleTools` (`:771`) / `exportToolSchemas` (`:837`) →
`availableToolsForState` (`:745`) → handlers in `tools/registry/insurance.ts` →
engine `non-crop-insurance.ts` → Night caller `settlementSweepsNight`
(`finance/lending-night.ts:127`) → observation (`observe.ts:1213`,
`observe-alerts.ts:711`) → ledger postings → `computeNav` cash bucket
(`scoring.ts:632`). Prompt §4 symbol locations re-verified; the resolved
`indemnityCentsFromPolicy` Night caller is crop settlement at
`finance/insurance-night.ts:268` in current source (prompt's `:241` was a dated lead).

## Symbol existence / caller checks (grep over `src/`)
- `coinsurancePayoutCents`, `claimNoticeMet`, `claimPayoutCents`, `policyActive`,
  `nonCropLapsedYear`, `settleDueNonCropPremiums`: defined in
  `engine/non-crop-insurance.ts`, called from `tools/registry/insurance.ts`,
  `tools/registry/observe.ts`, `engine/observe-alerts.ts`,
  `engine/finance/lending-night.ts`, `engine/programs.ts`,
  `engine/finance/obligations-night.ts` — live.
- `underwriterInspection`: definition + public-barrel exports only; sole internal
  caller is `inspectNonCropPolicy`, whose only callers are tests — **no live play
  caller** (INS-02).
- `nonCropInspectionKey`: never persisted in `src/` (INS-02).

## Not verified
Any dispatcher/runtime behaviour (registration-to-provider rendering at runtime,
phase gating in a live session, Night ordering in a running tick) — marked
not re-probed. Source arithmetic above can prove the INS-03/INS-04 impossibilities
of honest pricing, not that a given provider session succeeds.
