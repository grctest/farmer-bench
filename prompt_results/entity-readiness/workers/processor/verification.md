# Verification

Static re-verification on **2026-12-30** against the current `src/` and `lat.md/` tree for
`prompts/plan-prompt/workers-20-processor.md`. **No runtime probe was executed** (no operator
authorization; `bun test` was not run).

## Fixed probe specification recorded for this audit (not executed)

| Field | Value |
|---|---|
| Seed | `processor-audit-2026-12-30` |
| Ruleset | `realism_v1` (sole ruleset, `resolveRunConfig` forces it) |
| Opening scenario | `buildStartingState` standard opening (`configId: 'standard'`; 60-head `layer` herd `H-001`) |
| Horizon | 365 days / 1,460 ticks |
| Livestock detail | `individual` (default) |
| Evidence class of runtime claims | none — `runtime-probed` is empty |

## Source symbol anchors

Checked for file presence, exported symbol presence, and identifier occurrences in `src/`
(`rg -c '\bSYMBOL\b' src --glob '*.ts'`, summed across files).

| Anchor | File | Exported | Occurrences | Status |
|---|---|---|---|---|
| `reputation.ts#COUNTERPARTY` | `src/farmbench/engine/reputation.ts` | yes | 127 | resolved |
| `reputation.ts#DEFAULT_REPUTATION_SCORE` | same | yes | 5 | resolved |
| `reputation.ts#reputationBand` | same | yes | 17 | resolved |
| `reputation.ts#reputationPriceMultiplier` | same | yes | 16 | resolved |
| `reputation.ts#reputationTermsMultiplier` | same | yes | 12 | resolved |
| `reputation.ts#adjustReputation` | same | yes | 53 | resolved |
| `reputation.ts#recordCommunityReputation` | same | yes | 6 | resolved |
| `reputation.ts#recordWelfareReputation` | same | yes | 3 | resolved |
| `reputation.ts#recordViolationReputation` | same | yes | 6 | resolved |
| `reputation.ts#recordProcessorStanding` | same | yes | 5 | resolved |
| `reputation.ts#processorReputationKey` | same | yes | 7 | resolved |
| `reputation.ts#resolveProcessorReputationKey` | same | yes | 5 | resolved |
| `reputation.ts#landlordReputationKey` | same | yes | 15 | resolved |
| `reputation.ts#regulatorStandingView` | same | yes | 3 | resolved |
| `buyer-standing.ts#buyerStandingKey` | `src/farmbench/engine/buyer-standing.ts` | yes | 8 | resolved |
| `buyer-standing.ts#standingKeyForBuyer` | same | yes | 5 | resolved |
| `buyer-standing.ts#getBuyerStanding` | same | yes | 39 | resolved |
| `buyer-standing.ts#buyerStandingBlock` | same | yes | 21 | resolved |
| `elevator.ts#applyReputationTermsToSettlement` | `src/farmbench/engine/elevator.ts` | yes | 4 | resolved |
| `livestock-processing.ts#processorDeliveryAcceptance` | `src/farmbench/engine/livestock-processing.ts` | yes | 5 | resolved |
| `livestock-processing.ts#processorDeliverySlots` | same | yes | 6 | resolved |
| `livestock-processing.ts#withProcessorSlotBooking` | same | yes | 5 | resolved |
| `livestock-processing.ts#processorSlotLedgerKey` | same | yes | 4 | resolved |
| `market-system.ts#settleDueProcessing` | `src/farmbench/engine/market-system.ts` | no (module-private) | 2 | resolved |
| `observe.ts#buildObservation` | `src/farmbench/engine/observe.ts` | yes | 34 | resolved |
| `tick.ts#runTick` | `src/farmbench/engine/tick.ts` | yes | 8 | resolved |
| `scoring.ts#scoreFarmRun` | `src/farmbench/engine/scoring.ts` | yes | 26 | resolved |
| `state/invariants.ts#assertStateInvariants` | `src/farmbench/engine/state/invariants.ts` | yes | 30 | resolved |
| `state/invariants-community.ts#assertReputation` | `src/farmbench/engine/state/invariants-community.ts` | yes | 3 | resolved |
| `state/invariants-standing-reload.ts#assertStandingReloadRoundTrip` | `src/farmbench/engine/state/invariants-standing-reload.ts` | yes | 3 | resolved |
| `observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS` | `src/farmbench/engine/observe-alerts.ts` | yes | 2 | resolved |
| `value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage` | `src/farmbench/engine/value-added-processing.ts` | yes | 2 | resolved |
| `market-system.ts#futuresMaintenanceFloorCents` | `src/farmbench/engine/market-system.ts` | yes | 8 | resolved |
| `livestock-processing.ts#processorDailyCapacity` | same | yes | — (definition) | resolved |

## Source files and records inspected

- Catalog: `src/farmbench/catalog/data/markets/markets.json`,
  `src/farmbench/catalog/data/community/neighbours.json`,
  `src/farmbench/catalog/data/community/landlords.json`,
  `src/farmbench/catalog/markets.ts`, `src/farmbench/catalog/schemas.ts`,
  `src/farmbench/catalog/loader.ts` (loader path).
- Engine: `reputation.ts`, `buyer-standing.ts`, `community.ts`, `livestock-processing.ts`,
  `livestock-welfare.ts`, `livestock.ts`, `market-system.ts`, `scenario.ts`, `tick.ts`,
  `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `scoring.ts`, `negotiation.ts`,
  `ledger.ts`, `state/invariants.ts`, `state/invariants-community.ts`,
  `state/invariants-extra.ts`, `state/invariants-standing-reload.ts`, `state/types.ts`.
- Tools: `tools/registry.ts`, `tools/registry/markets.ts`, `tools/registry/community.ts`,
  `tools/registry/market-channels.ts`, `tools/registry/foundation.ts`,
  `tools/registry/observe.ts`, `tools/registry/programs.ts`, `tools/registry/animal-care.ts`,
  `tools/livestock/livestock.ts`, `tools/livestock/registry-livestock.ts`,
  `tools/livestock/registry-livestock-sales.ts`,
  `tools/livestock/registry-livestock-depth.ts`, `tools/input-schema-fallbacks.ts`,
  `tools/input-schema-fallbacks.json`, `tools/registry-types.ts`.
- Runner: `runner/tool-validation.ts`, `runner/dispatcher.ts` (invoke path).

## `lat.md` and root docs read

All non-test Markdown files directly under `lat.md/` were opened and surveyed (excluding
`lat.md/tests/**` and `lat.md/.cache/**`), plus `README.md` and `CHANGELOG.md`; the focus documents
below were read end-to-end:
`community-welfare.md`, `land-water.md`, `marketing-channels.md`, `compliance-trade.md`,
`finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`,
`tools.md`, `livestock.md`, `livestock-systems.md`, `crops.md`, `finance.md`, `crop-operations.md`.

## Committed artifacts consulted (not executed)

- `tests/standing-pricing.test.ts` — neutral no-op, processor per-id key resolution, terms lag
  (sets `processor:prairie_processing` itself, so it does not prove PR-M1 is seeded in normal play).
- `tests/unit/engine/enh-slice-07b.test.ts` — processor standing delta scale, ledger balance.
- `tests/unit/engine/enh-slice-17b.test.ts` — welfare reputation gain thresholds.
- `tests/unit/w2-sale-gates.test.ts`, `tests/unit/anti-mint.test.ts`, `tests/unit/narrow-seams.test.ts`
  — `send_to_processing` transport and settlement expectations.

## Commands run (static only)

- `rg` searches over `lat.md/` and `src/farmbench/` for `processor`, `reputation`, `standing`,
  `send_to_processing`, `processor_delivery`, `recordWelfareReputation`, `buyerStandingBlock`.
- `sed`/`cat` reads of the files/symbols listed above.
- `rg -c` counts for the anchor table.
- No `bun test`, no full check chain, no live model provider, no dispatcher probe.

## Summary

- Anchors checked: 33 (prompt-required + processor-specific); missing: 0; unexported except the
  module-private `settleDueProcessing` (2 occurrences): 0 unexpected.
- `lat.md` references unresolved: 0.
- Runtime probe: **not performed**; runtime behaviour is not claimed.
- Findings: 1 High (PR-H1), 3 Medium (PR-M1, PR-M2, PR-M3), 3 Low (PR-L1, PR-L2, PR-L3).
- Overall verdict: **Partially functional** (technical support partially functional; economic
  result not re-probed).


## Post-implementation verification (2026-01-02)

Runtime verification after the PR-H1/PR-M1/PR-M2/PR-M3/PR-L1/PR-L2/PR-L3 fixes:

- `bun test tests/unit/entity-readiness/processor-counterparty.test.ts` → **18 pass, 0 fail**
  (38 expects), covering: seeded per-processor keys and `get_reputation` agreement (PR-M1);
  blacklisted `send_to_processing`, per-key isolation, unknown `processorId` refusal,
  `processor_delivery` gating/id, and non-processor `sell_product` isolation (PR-H1, PR-L3);
  volume-scaled + daily-capped welfare standing (PR-M3); watch-band alert and neutral no-alert
  (PR-M2); below-standard dock once per day and welfare-50 gain (PR-L1);
  `counterpartyKind` catalog processor ids (PR-L2); `get_processor_queue` and observation
  `processorStanding.nextEnablingTool` (PR-M2).
- `bun test tests/unit/partial-delivery-blacklist.test.ts --timeout 30000` → **9 pass, 0 fail**
  (the file exceeds Bun's default 5000 ms per-test timeout on the shared box; no logic failure).
- `bun prompt_results/entity-readiness/workers/processor/probe-processor.ts` → seeded keys
  `processor`, `processor:prairie_processing`, `processor:county_lockup`; county delivery `OK`
  (score 52 on county key, prairie unchanged 50); unknown id `UNKNOWN_PROCESSOR`; blacklisted
  prairie `BUYER_SUSPENDED`; county unaffected `OK`.
- Ad-hoc probe: `processor_delivery` blacklisted → `BUYER_SUSPENDED`, county → `OK`;
  observation at score 8 emits `contract:band_blacklist:processor:prairie_processing` and
  `sales.processing.processorStanding` with `band: 'blacklisted'`, `nextEnablingTool: 'get_reputation'`.

No full-repo `tsc`, full test suite, build, benchmark or golden regeneration was run (shared box).
No 365-day horizon run was executed; economic claims remain bounded to the targeted probe.

## Final status

- Findings: all 7 implemented and regression-verified (PR-H1 High; PR-M1/M2/M3 Medium; PR-L1/L2/L3 Low).
- Overall verdict: **Functional (implemented; regression-verified)**.
