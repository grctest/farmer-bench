# Verification — feed-hazard auditor farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are **historical/committed-artifact** leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain, or live provider was run — runtime behavior is **not re-probed**. Design context: 365-day horizon, four phases; no run seed/ruleset/opening scenario is claimed as evidence.

## Overall verdict
- Technical support: **Partially functional** (orientation, health cuts, condition/mortality, quarantine and mycotoxin stages pass mechanically; the refusal stage fails; recovery discoverability is partial).
- Economic viability: **Not verifiable** — no fixed-seed 365-day run or avoided-loss measurement.

## Gate summary
| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | tool entries at `tools/registry.ts:127,168,189` and `tools/livestock/livestock.ts:81`; quarantine sub-action hidden from schema/description (F3) |
| Reachable | pass | `manage_livestock` requires livestock domain + herd (`livestock.ts:91-92`); storage/observability tools have no hidden prerequisites |
| Executed | partial | feed handler executes assessment but not refusal (F1); Night tick and market passes traced with callers |
| Effective | partial | health/feedQuality/mortality change; feed-time label caller-controlled (F2) |
| Observable/recoverable | partial | storage risk/readouts live; hazard notice unconsumed (F4); hold/dispose work but undiscoverable |
| Settled/durable | pass | feed/disposal ledger postings; Night shrink single writer (root lots skipped to avoid duplicate debit `market-system.ts:366-374`) |
| Repeatable/economical | not verifiable | no probe |

## Symbol-location audit
All prompt-cited symbols were found in the current tree: `livestock-depth.ts#feedHazardTrigger:91`, `#feedHazardLotNotice:116`, `#feedHazard:205`; `livestock-ration.ts#assessFeedHazard:313`; `livestock-health.ts#feedHazardHealthFactor:149`; `livestock-reserves.ts#reserveQualityReport:295`, `#conditionDrift:136`, `#dailyMortality`; `livestock-tick.ts#advanceHerdForTick:663`; `drying.ts#mycotoxinRiskIndex:751`, `#preSaleStorageRiskView:985`; `storage-logistics.ts#advanceWetHoldingClocks:405`; `infrastructure-assets.ts#failedStorageSpoilageFactor:700`; `market-system.ts#createMarketSystem:198`; `agronomy.ts#createAgronomySystem:775`; `crop-quality.ts#advanceStoredCropQuality:1005`; `observability.ts#observabilityToolEntries:2569`; `registry-livestock.ts#manageLivestock` (via `livestock.ts:93`); `storage.ts#storageToolEntries:1502`; `inputs.ts#inputsToolEntries:136`. No stale-path finding for these; only the hidden `feedSafetyAction` seam (F3).

## Probe limitations
No runtime, test-chain, or provider probe was run. Seed/ruleset/opening/horizon: not re-probed; 365-day horizon is design context only. All line numbers from 2026-11-27 reads; concurrent remediation edits may shift them.
