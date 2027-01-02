# Verification

Static re-verification on **2026-12-30** against the current `src/` and `lat.md/` tree.
No runtime (fixed-seed dispatcher) probe was run; every claim is `source-verified`.

## Recorded probe configuration (not executed)

- Seed `input-supplier-audit-1`; ruleset `realism_v1` / standard difficulty; opening
  scenario canonical `buildStartingState`; horizon 365 days / 1,460 ticks.

## Source symbol anchors

| Anchor (prompt citation) | File present | Symbol present | Exported | Identifier occurrences in `src/` (non-test) |
|---|---|---|---|---|
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | yes | yes | yes | 127 |
| `src/farmbench/engine/reputation.ts#reputationBand` | yes | yes | yes | 17 |
| `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` | yes | yes | yes | 16 |
| `src/farmbench/engine/reputation.ts#reputationTermsMultiplier` | yes | yes | yes | 12 |
| `src/farmbench/engine/reputation.ts#adjustReputation` | yes | yes | yes | 53 |
| `src/farmbench/engine/reputation.ts#recordCommunityReputation` | yes | yes | yes | 6 |
| `src/farmbench/engine/reputation.ts#landlordReputationKey` | yes | yes | yes | 15 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 17 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 9 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 29 |
| `src/farmbench/engine/reputation.ts#recordInputSupplierStanding` | yes | yes | yes | 5 |
| `src/farmbench/engine/reputation.ts#getInputSupplierReputationScore` | yes | yes | yes | 5 |
| `src/farmbench/engine/reputation.ts#regulatorStandingView` | yes | yes | yes | 3 |
| `src/farmbench/engine/sprayer-hygiene.ts#PESTICIDE_STORAGE_CENTS_PER_L` | yes | yes | yes | 2 |
| `src/farmbench/engine/sprayer-hygiene.ts#STORAGE_EFFICACY_HALF_LIFE_DAYS` | yes | yes | yes | 2 |

## Source files cited by this report (all present)

`src/farmbench/engine/reputation.ts`, `input-market.ts`, `input-supplier-standing.ts`,
`observe.ts`, `observe-views.ts`, `tick.ts`, `scoring.ts`, `state/invariants.ts`,
`state/invariants-community.ts`, `scenario.ts`, `negotiation.ts`, `community.ts`,
`tools/registry/inputs.ts`, `tools/registry/market-input-quote.ts`,
`tools/registry/community.ts`, `tools/registry/markets.ts`,
`tools/registry/advanced-systems.ts`,
`catalog/data/products/manifest.json`, `catalog/data/community/neighbours.json`,
`catalog/data/negotiation/profiles.json`, `catalog/products.ts`.

## lat.md references resolved

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/community-welfare.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-domains.md` | yes |

## Caller chains verified

| Chain | Symbols | Evidence |
|---|---|---|
| Quote | `get_input_market` → `getInputSupplierReputationScore` → `reputationServiceFeeMultiplier` → `inputMarketQuote` | `source-verified` |
| Order | `order_input` → supplier validation → `placeInputOrder` → `withSupplierSettlementStanding` → `recordInputSupplierStanding` → `adjustReputation` | `source-verified` |
| Cancel | `cancel_input_order` → `cancelInputOrder` → `recordInputSupplierStanding` (docked) + ledger refund + notice | `source-verified` |
| Delivery | `market-system.ts` → `deliverDueInputOrders` → inventory lot + ledger (no standing credit here — NEW-01) | `source-verified` |
| Observation | `buildObservation` → `buildObservationTail` → `observe-views.ts` reputation slice (score + band per counterparty) | `source-verified` |
| Invariants | `assertStateInvariants` → `assertReputation` (score 0..100 etc.) | `source-verified` |
| Scoring | `scoreFarmRun` → NAV; supplier standing not valued | `source-verified` |

## Registration / schema checks

- `order_input` (`inputs.ts:158`), `cancel_input_order` (`inputs.ts:492`),
  `get_input_market` (`markets.ts:2530`), `get_reputation` (`community.ts:428`): one
  registration each; no alias shadowing.
- Schema admission: `order_input` schema (via `schemaWithExtraArgs`) admits `product`,
  `qty`, `quantity`, `supplier`, `supplier_id`; `get_reputation` admits
  `counterpartyId`, `counterparty_id`, `id`.
- `availableToolsForState`: none of these tools has an `available` predicate or
  prerequisite domain; `order_input`/`cancel_input_order` are phase `M/A/E`,
  `get_input_market`/`get_reputation` are phase `*`.

## Summary

- Anchors checked: 16 (9 prompt-minimum + supplier-authority anchors); missing: 0.
- Zero-caller anchors: 0 (all named symbols have at least a declaration plus a caller or
  a schema/registration reference; `PESTICIDE_STORAGE_CENTS_PER_L` and
  `STORAGE_EFFICACY_HALF_LIFE_DAYS` are exported constants used by sprayer hygiene).
- Unexported anchors: 0.
- `lat.md` references unresolved: 0.
- Runtime probes: 0 (not authorized).

---

## Verification after implementation (2027-01-02)

Commands run against the fixed tree, with results. Narrow, file-scoped checks only.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/input-supplier.test.ts` | 13 pass / 0 fail (new regression file) |
| `bun test tests/unit/agent-readiness-v6-supplier-standing-shock-hedger-farmer.test.ts` | 9 pass / 0 fail |
| `bun test tests/unit/engine/input-macro-stockout.test.ts` | 12 pass / 0 fail |
| `bun test tests/unit/engine/specialty-input-depth.test.ts` | 10 pass / 0 fail |
| `bun test tests/unit/validity/v9-tool-boundary.test.ts tests/unit/tools/tool-name-surface.test.ts` | 21 pass / 0 fail |
| `bunx biome check <touched files>` | no errors (17 pre-existing warnings) |
| `lat check` | clean (exit 0) after the `lat.md/community-welfare.md` text update |

New tool registered: `settle_negotiated_input` (domain `negotiation`, phase `M/A/E`),
present in `advancedSystemsToolEntries` and the committed
`src/farmbench/validity/tool-allowlist.json`, so the V9 tool-boundary measurement stays
green.

Focused probes run during the fix:

- `get_input_market` quote for `fertilizer-n`: `supplierStandingScore: 50`,
  `supplierStandingBand: neutral`, `supplierStandingKey: input_supplier:coop_standard`,
  `nextEnablingTool: order_input`, and a `supplierStanding` block per supplier.
- `order_input seed-corn quantity 1`: `code: OK`, `supplierStandingDelta: 0`.

Not re-run (environment-limited / out of scope): whole-repo `bun run types`,
`bun run test`, golden/reference regeneration. A few unrelated suites in the shared
in-progress tree (`c2-wiring`, `planting-establishment`, `implementation-gaps-closure`)
fail on non-supplier assertions owned by other workers; none of the failures exercised
supplier standing, and the supplier-standing suites listed above are green.

Affected generated artifacts (not regenerated, per orchestrator instruction): adding the
`settle_negotiated_input` tool makes `docs/reference/tools/negotiation.json` stale in
`bun run docs:tools:check` (the same check also reports unrelated tools changed by
parallel workers in this session). Tool schema/registry parity is green
(`bun run tools:parity`: 552 registered, 560 provider schemas).
