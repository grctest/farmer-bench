# Verification — 25 identity-preserved contract grain

Method: manual source audit only (`read`/`grep`/`glob`, `lat_locate` attempted — no section match for the specialty query, fell back to direct reads). No bash, tests, lint, typecheck, `lat check`, scripts, or providers were run. Runtime behavior is **not re-probed**; every claim below is **source-verified** (current source read or grep), **committed-artifact** (`README.md`/`CHANGELOG.md` only), or **historical** (prompt §Current implementation notes, re-derived before use).

## §1 lat.md coverage

- Direct `lat.md/*.md` inventory taken by directory read: 59 markdown files. Named-but-absent: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` (not in listing).
- Read in substance: `compliance-trade.md` (Specialty contracts and identity preservation; Sprayer hygiene; Documents/label via grep), `crop-operations.md` (Nutrient uptake and settlement; Quality grading; Valuation and moisture; Harvest losses and field history), `crops.md` (Crop quality and rotation memory; Nutrients and fertilizer; Crop development/Yield and harvest headings), `marketing-channels.md` (Specialty contracts; Forward contracts and collections; Elevator and freight; Direct channels), `events-markets.md` (Markets and prices heading/structure), `machinery-labor.md`/`scheduler.md` (Work orders, Scheduling loop, Carry-over and resume headings + relevant sections), `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md` (Schema fallbacks, Argument normalization), `tools.md` (registry section via `registry.ts` @lat), plus root `README.md` and `CHANGELOG.md` in full.

## Dispatcher spine (verified once, applies to all stages)

`src/farmbench/tools/registry.ts#TOOL_REGISTRY` (orderedTools spread incl. `specialtyMarketToolEntries`, `inputsToolEntries`, `fieldWorkToolEntries`, `sprayerHygieneToolEntries`; duplicate-name throw in `TOOL_BY_NAME`), `#providerVisibleTools` (= non-placeholder), `#exportToolSchemas` (closed schemas; generated via `fallbackInputSchema`+`fallbackArgKeysFor` in `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`), `#availableToolsForState` (phase + availability + prerequisite domain), `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/runner/dispatcher.ts#invokeTool`. All cited symbols exist (each was read or grep-located); none invented.

## Caller / dead-symbol checks (grep, `src/farmbench` scope)

| Symbol | Hits | Conclusion |
|---|---|---|
| `specialtyContractDeadlines` | 1 (definition, markets-specialty.ts:131) | **Dead** — F25-01 confirmed still open |
| `cleanoutComplete` | engine definition only; 0 in tools | Dead helper — F25-04 (live gate is `cleanoutEvidenceStatus`) |
| `ipPremiumCents` | definition + caller inside `identityPreservedSettlementCents` | Live (indirect premium posting) |
| `failedLotPriceCents` | definition + `identityPreservedSettlementCents` + canola diversion in settle handler | Live |
| `barleyProteinPctFromNitrogen` | crop-completion-harvest, crop-operations (fertilise completion), observability guidance | Live in all three |
| `maltingBarleyQuality` | crop-quality definition + caller crop-completion-harvest:2334-region (harvest grading) | Live |
| `refugeOrderGate` / `seedOrderRefugeCheck` / `deliverDueInputOrders` / `requireSeedInventoryForPlantOrder` | inputs tool + placeInputOrder + plant-order gating/observation | Live; refuge requirement never activates (no `refuge_record` in terms) — F25-02 |
| `programmeIdForContract` / `seedSkuGateMet` | registry-work-order-planting (two sites: whole-field + zoned) | Live |
| `applyDeliveryWindowMisses` | definition market-system.ts:881; Night caller createMarketSystem:431 | Live for quantity-bearing bookings; inert for specialty (no quantity) — F25-01 |
| `cropSaleRedirectFor` | definition + sell_product routing | Live; never redirects to specialty |
| `signedSpecialtyContracts` in observe/scoring/invariants | observe.ts: worker-specialty only; scoring.ts: 0; invariants: worker only | No observation/scoring/invariant seam — F25-01/F25-07 note in Stage 7 |
| `refugeAcres` in `input-schema-fallbacks.json` `order_input` array | window-grep `"order_input":\[[^\]]{0,3000}refugeAcres` (and `refugeTotalAcres`, `refuge_total_acres`, `"refuge"`) → hit (single-line JSON overflows the grep record = match present) | Schema admits refuge aliases; TS hand maps contain no refuge keys (grep: no files) |

## Key arithmetic re-derived (source only)

- Malting band 9–12.5% (`crop-quality.ts#MALTING_PROTEIN_BAND_PCT`), protein `9.5+(effN−60)*0.022` clamp 7–16 (`crop-nutrients.ts#barleyProteinPctFromNitrogen`); e.g. soil supply default 20 lb/ac ⇒ in-band single-pass N ≈ (9−9.5)/0.022+60−20 = 37.3 to (12.5−9.5)/0.022+60−20 = 176.4 lb/ac (pre_plant). This proves reachability of the band arithmetic, **not** dispatcher success.
- Premium/downside: IP passed = graded price + premium (≤500¢/bu cap); failed = price −40¢/bu (`identityPreservedSettlementCents`); malting passed = settled+150¢/bu, failed = settled−40¢/bu (`maltingBarleySettlementCents` + handler constants). No persona P&L is claimed.

## Prior-ID disposition

- Prompt note "Still open (Medium): F25-01" — **confirmed current** by grep (above).
- Prompt note "Resolved since audit: none" — consistent with F25-02/F25-03/F25-06 source state found here; IDs F25-02…F25-06 in this pack are this audit's numbering for the gaps found (refuge, outlet parity, contract-optional settlement, provenance, duplicate-sign), derived from current source, not carried over as status.

## Not verified (explicit)

Runtime dispatch, scheduler completion timing, Night ordering, and any 365-day profitability: **not re-probed**. `get_crop_guide`/`get_input_market`/`get_profit_levers`/`get_field_status` verified for existence/registration only, not full handler semantics.
