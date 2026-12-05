# 64 — Verification (seed-supply refuge farmer)

## Method and hard constraints honoured

- Read the full prompt (86 lines), §1 lat focus list, root `README.md`
  (51 lines) and `CHANGELOG.md` (48 lines). Lat files read directly:
  `tool-plumbing.md`, `machinery-labor.md` (Inputs and upkeep, Fuel),
  `nutrient-herd-detail.md`, `compliance-trade.md` (Specialty contracts),
  `events-markets.md` (Supply shocks), `enterprise-economics.md` (Varieties),
  `catalog-domains.md`, `finance.md`, `scheduler.md`, `tool-domains.md`,
  `tool-catalog.md`, `tools.md`, `state-seams.md`, `invariants.md`,
  `simulation.md`, `scoring.md`, `information-programs.md`,
  `livestock-systems.md`, `livestock.md` (partial, lines 1–80 +
  herd/tick sections via source). The §1-named files
  `lat.md/agent-readiness.md`, `remediation-state.md`,
  `code-quality-improvements.md` **do not exist** in the current `lat.md/`
  directory listing (source-verified) — direct reads used instead.
- `lat locate` was attempted (`Tools`, `machinery-labor`, `tool-plumbing`,
  focus headings): every query returned "No sections matching query".
  Recorded as a tooling limitation; no semantic search was used (also
  prohibited by task constraints: read/glob/grep/lat_locate only).
- **Never used bash/shell.** No tests, lint, typecheck, `lat check`,
  scripts or providers were run. Runtime behaviour is **not re-probed**;
  every material claim is labelled source-verified / committed-artifact /
  historical. No source, test, catalog, `lat.md/` or prompt files modified.
  Writes only under `prompt_results/agent-readiness-v6/seed-supply-refuge-farmer/`.

## Shared plumbing trace (all stages)

`TOOL_REGISTRY` (duplicate-throwing index) →
`providerVisibleTools`/`exportToolSchemas`
(`src/farmbench/tools/registry.ts:584-900`) →
`availableToolsForState:745` (phase + `available()` + prerequisite domain) →
`normalizeToolArgKeys` (`tools/registry-types.ts:358`) →
`validateToolArgs` (`runner/tool-validation.ts:106`, Ajv closed schemas,
attestation keys echoed) →
`invokeToolCore` (`runner/dispatcher.ts:1051`; round/phase/idempotency
guards; handler result state committed at `:1743` even for rejection codes —
load-bearing for 64-H1) →
handler → engine → Night systems (`engine/systems.ts#createStandardSystems`,
`catalogSystemOptions`) → `buildObservation`
(`engine/observe.ts#buildObservation:2965`) → ledger (`engine/ledger.ts#postLedgerEntry`,
balanced-only) → invariants hub (`engine/state/invariants.ts#assertStateInvariants`).

## Symbol existence / live-caller checklist (source-verified)

Prompt §4 symbols all exist at the named owners except split-owner moves
noted: `inputsToolEntries` (`tools/registry/inputs.ts:154`),
`marketsToolEntries` (`tools/registry/markets.ts`, `get_input_market:1677`),
`macroAdjustedUnitPriceCents/supplierOrderFill/INPUT_STOCK_CAPS/seedOrderDepositCents/
seedOrderRefugeCheck/placeInputOrder/deliverDueInputOrders`
(`engine/input-market.ts`), `createSupplyShockSystem/supplyShockPriceMultiplier/
rationedSupplyQuantity/activeRationingShock` (`engine/supply-shocks.ts`),
`refugeOrderGate` (`input-market.ts:1231`), `REFUGE_REQUIRED_PCT/refugeComplianceMet/
stewardshipAudit/postStewardshipFine` (`engine/specialty-contracts.ts`),
`seedRateSeedsPerAcre` (`catalog/seed-populations.ts:203`, callers in
`registry-work-order-planting.ts:831,848,1033`),
`require/consumeSeedInventoryForPlantOrder/inputMarketObservation`
(`input-market.ts:1350,1408,1496`), `createPlantingWorkOrder`
(`registry-work-order-planting.ts:498`, caller `registry/field-work.ts:341`),
`maybeActivateCropWorkOrder` (`registry-work-orders.ts:2520`),
`runScheduler` (`engine/scheduler/index.ts:678`, caller `:2257`),
`buildObservation`, `postLedgerEntry`, `assertStateInvariants`,
`assertAdvancedSystemsState`, `scoreFarmRun` — all with live callers traced
in stage docs. New post-remediation symbols confirmed:
`REPLANT_SEED_UNITS/REPLANT_YIELD_FACTOR` (`engine/emergency-response.ts:164`).

Dead/no-caller symbols found (findings): `seed_receipt:<lot>` writer (none),
`extendedSystems.inputMarket.stock` writer (none),
`programmeRequiresRefuge` true-branch (no programme document).

## Resolved-guard re-checks (do not re-report as open)

- **M-64-1 resolved — confirmed source-verified, stronger than note:**
  `catalogSystemOptions` sets `shocksEnabled=true` unconditionally when the
  catalog carries supply shocks (`engine/systems.ts:89-104`); the
  `shockFrequencyMultiplier` only scales the annual roll
  (`supply-shocks.ts:269-279`).
- **SS-01 holds — confirmed:** seed consumed once at bound work-order
  activation only, `ALREADY_CONSUMED` on retry (`input-market.ts:1408-1429`,
  `planting.ts:1442-1456`).
- **SS-04 holds — confirmed:** caller `supplierStockUnits` is ignored and
  echoed; fill derives from cap/persisted seam + standing
  (`input-market.ts:658-676,1001`).
- **M-64-2 / M-64-3 still open — confirmed** at current owners
  (`input-market.ts#refugeOrderGate`, `planting.ts:1405`); reported as
  64-M1/64-M2, not re-darkened.

## Limits

- Grep overflow on minified `input-schema-fallbacks.json` (5 lines >64KB)
  and a few very long lat lines: schema-key parity for seed-lot/refuge keys
  labelled not-verifiable (64-L1) rather than asserted broken.
- Source-derived arithmetic (90% fill, caps) proves inconsistency between
  quote and mutation; it cannot prove dispatcher runtime success — hence
  no runtime-probed claims and economic verdict stays not-established.
- Seed/ruleset/horizon for any future probe: `--seed 1`, single
  `realism_v1` ruleset (README), 365-day horizon — recorded, not executed.
