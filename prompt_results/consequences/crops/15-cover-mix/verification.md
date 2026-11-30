# Verification (cover mix)

No runtime probe, test, lint, typecheck, `lat check`, full check chain, or live provider was executed in this audit. All claims below are source-derived; dispatcher success is explicitly not claimed.

## Source checks performed

- Read `prompts/consequences/crops/15-cover-mix.md`, `prompts/consequences/README.md`, non-test `lat.md/*.md` docs (crops, architecture, scoring, tool-catalog, tool-plumbing, tools, navigation, agent-readiness, remediation-state), root `README.md` and `CHANGELOG.md`, catalog `cover_mix.json` and seed-population rows (rye 18,000 / crimson clover 60,000 / oilseed radish 25,000).
- Verified by read/grep: `INTERCROP_PROFILES`, `terminateIntercrop`, `grazeCoverCrop`, `intercropFactor`, `intercropAlerts`, `COVER_TERMINATION_CROP_IDS` (includes `cover_mix`), `coverCropNitrogenCredit`, `advanceWeedSeedbank`, `soilServiceCreditCents`, `rotationQualityCreditEligibleSuccessor`, `rotationPathogenPressure`, `harvestToInventory`, `settledLotPriceCents`, `GRADE_DISCOUNTS`, `buildSettlementTicket`, `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `normalizeToolArgKeys`, `validateToolArgs`, `invokeTool`, `runTick`, `buildObservation`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `assertStateInvariants`.
- Prompt-listed but caller-unconfirmed in this audit: tool-layer `tools/registry/intercropping.ts` handlers (`plant_intercrop`, `terminate_intercrop`, `graze_cover_crop`), `traceabilityComplete`, `field-state.ts` (`weedSeedbank`), `mycotoxinRiskIndex`-adjacent moisture gates for cover lots.

## Year-boundary and replay assertions (source-derived, not probed)

- Day-365 rollover carries the unterminated stand, `weedSeedbank`, residue, lost N/quality/weed legacy and the service-credit watermark; no reset hook was located.
- Termination completion is single-settlement by wiring; the credit watermark's duplicate/replay guard is unconfirmed (see findings).
- `postLedgerEntry` appends once per charge; replay re-reads persisted field state and ledger.

## Run identity

- Seeds `1`, `2`, `3`; ruleset `standard`; observability `full`; perturbation `baseline`; 365-day horizon (730 days for weed-seedbank and year-boundary legacy); `realism_v1` advisory only. No probe executed for any seed.

## Per-gate evidence map

| Gate | Key symbol | Verdict |
|---|---|---|
| 1 Triggerable | `intercropping.ts#terminateIntercrop` | Fully functional |
| 2 Immediate | `soil.ts#advanceWeedSeedbank` | Fully functional |
| 3 Progressive | `scoring.ts#soilServiceCreditCents` | Fully functional |
| 4 Propagating | `soil.ts#coverCropNitrogenCredit` | Fully functional |
| 5 Persistent | `soil.ts#advanceWeedSeedbank` | Fully functional |
| 6 Observable | `intercropping.ts#intercropAlerts` | Partially functional |
| 7 Recoverable | `intercropping.ts#grazeCoverCrop` (forfeit unconfirmed) | Partially functional |
| 8 Valued | `market-sale-paths.ts#settledLotPriceCents` (null branch unconfirmed) | Partially functional |
| 9 Settled | `scoring.ts#soilServiceCreditCents` (watermark unconfirmed) | Partially functional |
| 10 Repeatable | `soil.ts#advanceWeedSeedbank` | Partially functional |

## Unverified items

- Dispatcher acceptance of late seeding, skipped/late termination, premature grazing, residue removal, and attempted sale (reachability is by schema/handler wiring, not by probe).
- Null-price refusal branch; service-credit watermark; premature-grazing domain outcome including the no-herd seam; residue-removal settlement.
- Profitability or cost-effectiveness of any cover-mix chain; there is no sale revenue by design and calibration is externally sourced with `confidence: low` provenance.
