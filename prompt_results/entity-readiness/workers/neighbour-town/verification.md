# Verification — `neighbour-town` (Milltown)

## Basis and persona

| Item | Recorded value |
|---|---|
| Fixed seed | `farmbench-audit-neighbour-town-02` |
| Ruleset | `standard` (`src/farmbench/engine/scenario.ts#buildStartingState` sets `configId:'standard'`) |
| Opening scenario | default `buildStartingState` home-place farm; neighbours and `neighbour:neighbour-town` reputation key seeded (`scenario.ts:752-815`) |
| Horizon | 365 days, 4 phases/day, 1,460 ticks |
| Scope | single stakeholder `neighbour-town` (town 2.5 km south, `DONATION_COUNTERPARTY_KINDS` member); reputation/land interaction only; no home-life simulation |

## Method

1. Read the design docs first: all non-test Markdown directly under `lat.md/`
   (focus: `community-welfare.md`, `land-water.md`, `marketing-channels.md`,
   `compliance-trade.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`,
   `tool-domains.md`, `tool-plumbing.md`, `tools.md`), plus root `README.md` and
   `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status.
2. Adopted the persona above and formed findings source-first; the prior report
   in this folder was read only after the doc pass and treated as a historical
   lead.
3. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
   `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
   `invokeTool` → handler → engine mutation → scheduler/Night → observation →
   ledger/scoring → invariants, searching for callers of every named helper.
4. Re-verified the prompt's "resolved" items and remaining caveats against
   current source; no defect was closed on historical evidence.

## Runtime status

**Runtime behavior was not re-probed.** No fixed-seed public-dispatcher probe was
run (not authorized), so no dispatcher-path success, terminal hash, NAV or profit
figure is claimed. The following were explicitly **not run**: `bun test`, any
test harness, the full check chain, CI checks, or a live model provider/LLM API.
All material claims are therefore **source-verified**, **committed-artifact**
(the lat.md docs, catalog JSON and prior report/caveat IDs are historical), or
**historical**; none is **runtime-probed**.

## Symbols resolved against current tree (source-verified)

| Prompt-cited symbol | Resolved location / status |
|---|---|
| `catalog/data/community/neighbours.json` | row `neighbour-town`, `town`, 2.5 km south, standing 50; present |
| `catalog/data/community/landlords.json` | `landlord-hansen` only; not the town (expected) |
| `reputation.ts#COUNTERPARTY` | `reputation.ts:16-40`; no `town` member (identity satisfied via neighbour catalog) |
| `reputation.ts#DEFAULT_REPUTATION_SCORE` | `reputation.ts:65`, value 50 |
| `reputation.ts#reputationBand` | `reputation.ts:93-100` |
| `reputation.ts#reputationPriceMultiplier` | `reputation.ts:103-106`; consumers listed in finding TWN-M1 |
| `reputation.ts#reputationTermsMultiplier` | `reputation.ts:109-111`; consumers listed in TWN-M1 |
| `reputation.ts#adjustReputation` | `reputation.ts:196-249` |
| `reputation.ts#recordCommunityReputation` | `reputation.ts:444-458`, writes `neighbour:<id>` |
| `reputation.ts#landlordReputationKey` | `reputation.ts:161-177` |
| `reputation.ts#regulatorStandingView` | `reputation.ts:492-515`, attached at `observe-views.ts:6055` |
| `observe.ts#buildObservation` | `observe.ts` (externalities at `:3197-3250`; neighbours projected in `observe-views.ts:2147-2184`) |
| `tick.ts#runTick` | `tick.ts:83-119`, invariants at `:116-118` |
| `scoring.ts#scoreFarmRun` | `scoring.ts:1291-1330`; standing bucket at `:629-653` |
| `state/invariants.ts#assertStateInvariants` | `invariants.ts:127-205`, community checks at `:191-195` |
| `tools/registry/community.ts#FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT` | `registry/community.ts:119`, value 100 |
| `engine/community.ts#TOWN_DONATION_MAX_DISTANCE_KM` | `community.ts:104`, value 5 |
| `tools/registry/community.ts#communityToolEntries` | `registry/community.ts:419-1972`, orders 83–91 |
| `registry.ts#TOOL_REGISTRY`/`#providerVisibleTools`/`#exportToolSchemas` | `registry.ts:844-905`, `:968-969`, `:1157-1184` |
| `registry.ts#availableToolsForState` | `registry.ts:1054-1088` |
| `tool-validation.ts#validateToolArgs` / `registry-types.ts#normalizeToolArgKeys` | `runner/tool-validation.ts`; `registry-types.ts:354-377` |
| `dispatcher.ts#invokeTool` | `runner/dispatcher.ts` (`invokeToolCore` guards; invariants at `:1620`) |

All cited symbols exist in the current tree. Where a doc-described helper is
advisory only (`work-order-planning.ts#pricedSprayStandingMultiplier`,
`settlementInput:false`) this is stated in the relevant stage document.

## Caveat re-verification (historical → current)

| Prior caveat | Current evidence | Verdict |
|---|---|---|
| TWN-C1 — lend/return mints unbounded cash and standing | `registry/community.ts#share_equipment:1172-1287`, `#return_equipment:1298-1381`; no cycle cap, no elapsed-time guard; `onLoanTo` not a scheduler gate; standing not donation-neutralized in `scoring.ts:637-649` | **Open — Critical** |
| TWN-M1 — town standing has no priced consumer | all price/term multipliers keyed on buyer/landlord/lender/vet/etc.; `trade_with_neighbour` refuses town; observation/spray multiplier advisory | **Open — Medium** |
| TWN-M2 — bare neighbour id reports fabricated neutral score | `get_reputation:466` falls through for `neighbour-town`; seeded key is `neighbour:neighbour-town` | **Open — Medium** |
| TWN-M3 — `donate` ignores schema-admitted `productId` | `donate:1404` reads `product` only; schema admits `productId` at `input-schema-fallbacks.ts:46-62`; no alias maps it to `product` | **Open — Medium** |
| TWN-M4 — donation receipts grow without bound | `commitDonation:373-383` appends with no trim; `resetFoodBankIntake:339` preserves; `assertFoodBankIntake:92` throws above 10,000 | **Open — Medium** |
| TWN-L1 — town and food bank share one daily intake window | single `FoodBankIntakeState.remainingUnits` shared by both admitted kinds | **Open — Low** |

An additional localized Low finding (TWN-L2: no per-neighbour band/enabling tool
in `buildObservation`) was derived from current source this run.

## Resolved items (verified, not re-reported)

Per-role wage bands (`labour-management.ts#ROLE_WAGE_BAND:133`), overtime
multiplier (`labour-management.ts#NIGHT_RESERVE_OVERTIME_MULTIPLIER:174`),
`orderHours = 0` at Night (`labor-system.ts:756-758`), named-lessor standing in
NAV (`lease-shared.ts#NAMED_LANDLORD_ID:9` → `scenario.ts:573,813` →
`reputation.ts#landlordReputationKey` → `scoring.ts:657-660`), supplier/buyer
standing (`reputation.ts#recordInputSupplierStanding:390`, `buyer-standing.ts#buyerStandingKey:27`),
certification gates (`labour-management.ts:416-433`), FOR-01 foreman override
(`delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE:41`), delegated spend bound
(`workforce.ts#MAX_SPEND_AUTHORITY_CENTS:68`) and regulator standing on the
observation path (`reputation.ts#regulatorStandingView:492`, `observe-views.ts:6055`)
are all present in current source and are excluded from the open findings.

## Evidence class summary

- **Source-verified:** all stage matrices, traces, findings and fixes above.
- **Committed-artifact:** `lat.md/*`, `README.md`, `CHANGELOG.md`, `neighbours.json`,
  `landlords.json`, and the prior report/caveat IDs used only as historical leads.
- **Runtime-probed:** none.
- **Historical:** prior `prompt_results/.../neighbour-town/*` report and the
  `core_plans/_work/digests/C16-workers.md` caveat labels.
