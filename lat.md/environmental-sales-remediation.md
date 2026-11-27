# Environmental and sales remediation

The environmental- and sales-readiness findings are integrated: the audited mechanics now settle through one authority, are perceivable through tools, and are proved by committed counterfactuals.

## Tool contracts and perception

Agents can express and follow every documented action through one schema and tool-name authority.

[[src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor]] derives provider schemas from handler keys and filters advertised caller-price aliases derived from [[src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS]] and the livestock and specialty denylists; [[tests/unit/tool-schema-parity.test.ts]] pins schema-versus-handler parity. [[src/farmbench/engine/enabling-tool-integrity.ts]] validates `tool + optional action` references, and [[src/farmbench/engine/observe-alerts.ts#noticeEnablingTool]] normalises every alert, notice and opportunity hint so text-only agents never follow a phantom tool. [[src/farmbench/tools/registry/quotes.ts]] registers read-only discovery and quote tools for spot prices, futures curves, options, market channels, quality schedules, cull and auction quotes, lot provenance, residue, disease, siting, microclimate and disaster aid; all project existing engine helpers and never create a second price authority.

## Engine-authoritative settlement

Caller-supplied values no longer mint cash, and each priced concept has one authority.

[[src/farmbench/engine/markets.ts#spotQuoteForLot]] is the single pre-sale quote chain used by settlement and observation; the `premiumSignalled` book-value floor was removed so a grade downgrade always cuts payable cash. [[src/farmbench/engine/markets.ts#sellSpotLot]] validates against the engine quote. Force-majeure ticks, co-op equity, ancillary income rates, option exercise, negotiation reservation prices and processing transport payouts are state-derived, with rejected arguments echoed in `ignoredArgs`; [[tests/unit/anti-mint.test.ts]] drives the adversarial callers. [[src/farmbench/engine/elevator.ts#gradeDiscountTableCents]], [[src/farmbench/engine/drying.ts#dryerBatchFuelGallons]], [[src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor]], chain-audit credit and egg premiums now have live settlement callers, while machinery resale keeps its intentional loss-making basis in [[src/farmbench/engine/machinery.ts#withRecomputedResale]].

## Weather, physics and reachability

Wired gates now fire at Iowa-plausible rates instead of sitting behind unreachable thresholds.

[[src/farmbench/catalog/data/events/events.json]] gives every hazard a non-zero annual probability (derecho about one in seventeen, flood one in twelve, severe drought one in ten, blizzard one in four, heat dome one in six, hail one in five, smoke one in eight). [[src/farmbench/engine/run-config.ts#publishWeatherSeed]] stamps the authoritative seed in [[src/farmbench/engine/facade.ts#createRun]], so metered energy and auction quotes vary by seed. The uniform hail floor was removed; WFPS, waterlogging, drowning, flowering heat, mite damage and frost bands were recalibrated to live weather, and tile drainage with pond depth now reaches [[src/farmbench/engine/soil.ts#updateSoilWithFlux]]. [[src/farmbench/engine/weather.ts#MICROCLIMATE_CATALOG]] seeds per-field frost, hail and drydown profiles, and field forecasts and settlement route through [[src/farmbench/engine/weather.ts#weatherForField]].

## NAV and counterfactual evidence

Every audited lens now has a committed paired comparison on a profitable seed.

[[src/farmbench/engine/scoring.ts#environmentalQualityBreakdown]] prices standing, soil quality, structure condition, honey grade, herd condition, power continuity and traceability with signed neutral defaults, and [[src/farmbench/season/attempt.ts#terminalSettlementPosting]] posts forced-liquidation payouts. [[src/farmbench/runner/lifecycle-drivers-environmental.ts]] holds a declarative registry of lens arms; [[src/farmbench/runner/scenario-library.ts]] runs each careful-versus-control pair and asserts a positive NAV or cash delta, and [[scripts/check-reference-year.ts]] recomputes the published deltas and profit prose. [[docs/reference/scripted-year-baseline.json]] therefore carries 113 lens counterfactuals; seed 3 is the profitable reference seed and the harness refuses to grade a lens on a losing seed.

## Fail-closed gates and recovery

Evidence gates now fail closed and failed certifications can be recovered in-run.

Enrollment rejects missing practice or acreage evidence, appeal evidence is corroborated from filed state, receiving inspection always runs, and residue tests cover every saleable lot. [[src/farmbench/engine/certifications.ts]] exposes a paid in-season reinstatement path, and [[src/farmbench/engine/finance/lending-night.ts]] runs the nightly certification audit hook. Delivery enforcement is escalate-only, miss penalties post cash, and [[src/farmbench/engine/marketing-contracts.ts]] excludes moisture-rejected bushels from shortfall default.

## Verification boundary

The targeted suites for every wave pass; global gates remain blocked by an unrelated external commit.

New regression files include [[tests/unit/tool-schema-parity.test.ts]], [[tests/unit/enabling-tool-integrity.test.ts]], [[tests/unit/nav-authority.test.ts]], [[tests/unit/counterfactual-harness.test.ts]], [[tests/unit/anti-mint.test.ts]], [[tests/unit/reachable-thresholds.test.ts]], [[tests/unit/fail-closed-evidence.test.ts]], [[tests/unit/observation-completeness.test.ts]], [[tests/unit/tool-discovery.test.ts]], [[tests/unit/microclimate-tails.test.ts]], [[tests/unit/physiology-tails.test.ts]] and [[tests/unit/sales-tails-contracts.test.ts]], [[tests/unit/sales-tails-ranking.test.ts]], [[tests/unit/sales-tails-energy.test.ts]], [[tests/unit/sales-tails-delivery.test.ts]] and [[tests/unit/sales-tails-coop.test.ts]]. `bun run reference:check` passes. An external commit added `tests/unit/v6-*` files with broken relative imports and source seams whose state fields are absent; those pre-existing type failures are outside this remediation and are documented in [[lat.md/validity-evidence.md]].
