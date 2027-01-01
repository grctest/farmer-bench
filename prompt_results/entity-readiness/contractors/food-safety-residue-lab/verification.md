# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree.
No runtime probe was executed (no operator authorization); `bun test`, the full check
chain and a live model provider were not run.

## Source symbol anchors

| Anchor | File | Symbol | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/food-safety.ts#residueTestRequired` | yes | yes | yes | 21 |
| `src/farmbench/engine/food-safety.ts#residueTestOutcome` | yes | yes | yes | 7 |
| `src/farmbench/engine/food-safety.ts#traceabilityComplete` | yes | yes | yes | 18 |
| `src/farmbench/engine/food-safety.ts#herdWithdrawalActive` | yes | yes | yes | 10 |
| `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive` | yes | yes | yes | 6 |
| `src/farmbench/engine/food-safety.ts#lotWithdrawalProbe` | yes | yes | yes | 5 |
| `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` | yes | yes | yes | 9 |
| `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation` | yes | yes | yes | 1 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry/food-safety-residue-lab.ts#foodSafetyResidueLabToolEntries` | yes | yes | yes | 2 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | 2 |

## Source files cited

- `src/farmbench/engine/food-safety.ts`
- `src/farmbench/engine/livestock-sale-gate.ts`
- `src/farmbench/engine/livestock-health.ts`
- `src/farmbench/engine/livestock-husbandry.ts`
- `src/farmbench/engine/calibrated-livestock.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/compliance.ts`
- `src/farmbench/engine/finance/compliance-night.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/reputation.ts`
- `src/farmbench/engine/buyer-standing.ts`
- `src/farmbench/engine/community.ts`
- `src/farmbench/engine/dairy-operations.ts`
- `src/farmbench/engine/specialty-contracts.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/tool-codes.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/tools/registry/food-safety-residue-lab.ts`
- `src/farmbench/tools/registry/quotes.ts`
- `src/farmbench/tools/registry/w3-read-tools.ts`
- `src/farmbench/tools/registry/markets.ts`
- `src/farmbench/tools/registry/market-channels.ts`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts`
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts`
- `src/farmbench/tools/livestock/registry-livestock.ts`
- `src/farmbench/tools/registry/animal-care.ts`
- `src/farmbench/tools/registry/community.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/livestock.md` | yes |
| `lat.md/livestock-systems.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/provenance-integrity.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/invariants.md` | yes (but does not name `assertFoodSafetyState` — LAB-L2) |
| `README.md` | yes |
| `CHANGELOG.md` | yes |

## Spot checks recorded

| Check | Result |
|---|---|
| `run_residue_test` registered exactly once | yes (`registry.ts:155`, `food-safety-residue-lab.ts:599`) |
| Duplicate-name guard exists | yes (`registry.ts:948`) |
| `withdrawal_active` field in `residueTestOutcome` call from lab | **false** — hard-coded `false` at `food-safety-residue-lab.ts:279` (LAB-H1) |
| `RESIDUE_HOLD_ACTIVE` in `tool-codes.ts` | **no** (LAB-C1) |
| Honey harvest lot has lineage | **no** — no `origin`/`sourceHerdId`/`seedLotId` (LAB-C2) |
| Fine cash gate | present in both lab and sale paths (LAB-H2) |
| `assertFoodSafetyState` in invariant hub | yes (`invariants.ts:176`) |
| `residueFinePosted` validated as literal `true` | yes (`invariants-extra.ts:3490`) |
| `scoreFarmRun` reads ledger balances | yes (`scoring.ts:1408`) |
| No runtime probe run | yes, unmodified |

## Summary

- Anchors checked: 16; missing: 0; unexported: 0.
- New findings: 2 Critical, 3 High, 7 Medium, 3 Low.
- Carried-over findings: H-1 not resolved (current source contradicts note);
  LAB-01 and LAB-03 resolved; LAB-02 still open.

## Post-implementation verification (2026-12-31)

Runtime verification after implementing every finding:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-food-safety-residue-lab.test.ts` | 41 pass / 0 fail |
| `bun test tests/unit/runner/apiary-tools.test.ts` | 16 pass / 0 fail |
| `bun test tests/unit/contractfixes-contractors.test.ts` | 7 pass / 0 fail |
| `bun test tests/unit/engine/honey-storage-environmental.test.ts` | 8 pass / 0 fail |
| `bunx biome check <11 touched files>` | 0 errors (13 pre-existing warnings) |
| `bunx tsc --noEmit` | exit 0 |
| `lat check` | no new errors from the edited lat.md sections (pre-existing unrelated repo errors remain) |

Re-checked spot claims:

| Check | Result |
|---|---|
| `RESIDUE_HOLD_ACTIVE` in `tool-codes.ts` (`isKnownToolCode`) | **yes** (LAB-C1) |
| Honey harvest lot carries `origin.apiaryId` and sells end to end | **yes** (LAB-C2) |
| `run_residue_test` uses per-lot withdrawal probe | **yes** (LAB-H1) |
| Cash-short residue fine accrues to `accounts_payable`, `fineDeferredCents` exposed | **yes** (LAB-H2) |
| Tainted colony harvest refused; clearance requires recorded disposal or colony pass | **yes** (LAB-H3) |
| `run_residue_test.testKind` screens only its hazard | **yes** (LAB-M1) |
| Replay of failed screen free; explicit `retest:true` charges once | **yes** (LAB-M2) |
| `get_food_safety_status`/`get_residue_status` publish `residueTestFeeCents` | **yes** (LAB-M3) |
| `clear_honey_residue` emits a registered enabling tool | **yes** (LAB-M4) |
| `get_residue_status` uses per-lot withdrawal preview | **yes** (LAB-M5) |
| Donation/neighbour milk uses the per-lot withdrawal probe | **yes** (LAB-M6) |
| Paid residue violation is inspected once; lottery adds no second fine | **yes** (LAB-M7) |
| `cancel_residue_test` returns `OK`/`pendingScreen:false` for an untested lot | **yes** (LAB-L1) |
| Lab tools and `assertFoodSafetyState` documented in `lat.md` | **yes** (LAB-L2) |
| Fee and fine post through once-keyed ledger helpers | **yes** (LAB-L3) |

Golden/reference artifacts whose state hash includes a residue failure, a forced honey
treatment, or a cash-short fine may be stale and were not regenerated; the comparability
impact is that persisted state now carries the accounts-payable liability, the
`inspected:true` residue violation, and the `residueDisposalTick` apiary marker.
