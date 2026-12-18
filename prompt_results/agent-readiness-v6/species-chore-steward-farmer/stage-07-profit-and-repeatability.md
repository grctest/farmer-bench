# Stage 7 — Profit and repeatability

**Stage verdict: technically partially functional (defects SC-01–SC-06); economically not established.** A source-only audit must not claim a profitable persona run, and the fixed-seed dispatcher probe was skipped.

## Settlement and durability trace (source-verified)

| Gate | Current truth | Exact symbol |
|---|---|---|
| Chore cash posting | Each chore posts a balanced labour-debit/cash-credit ledger entry and sets `finance.cashCents = accountBalanceCents(ledger,'cash')`. | `species-husbandry.ts:553-580`; `ledger.ts#postLedgerEntry` |
| Egg lot NAV | Minted lot `valueCents = dozens*EGG_CENTS_PER_DOZEN` is summed into the inventory bucket by scoring. | `species-husbandry.ts:429`; `automation-effects.ts#EGG_CENTS_PER_DOZEN:78-81`; `scoring.ts#collectRawSums:771-775` |
| Herd-value NAV | Chore health deltas feed `livestockNavValueCents`, which rescales opening value by head/health/condition with caps (head 1.5×, health/condition 1.2×). | `zone-observability.ts#livestockNavValueCents:320-360`; `scoring.ts#scoreFarmRun` |
| Sale outlet | `sell_product product=eggs` derives price from catalog/state (dozen units, shell/housing multipliers), applies food-safety and withdrawal gates, removes lot value proportionally and posts `livestockSaleBookValueEntries`. | `registry-livestock-sales.ts:613,652,720-738,1230,1298-1337,1487-1497`; `livestock-value.ts#livestockSaleBookValueEntries:369-436` |
| Care/health settlement | Care stamps age in `careStatus`; neglect/health penalties persist and feed welfare/health; `assertStateInvariants` checks ledger cash equality, posting id uniqueness, finite/positive quantities. | `care.ts#careStatus:399-450`; `state/invariants.ts:1232-1259,1514-1565` |
| Year boundary | Season horizon 365 days / 1,460 ticks; opening state immutable; forced-liquidation basis posted only at terminal. Chore stamps use `yearIndex*365 + day` ordinals, so they remain ordered across the boundary. | `README.md`; `scenario.ts`; `scoring.ts#terminalSettlementPayout`; `species-husbandry.ts#choreOrdinal:116-118` |

## Duplicate / quantity / rollback checks (source-verified)

- **Duplicate egg lot id:** `EGG-CHORE-<herdId>-<yearIndex>-<day>`; same-day collection is refused by an explicit per-chore guard (`species-husbandry.ts:351-357`), and mint is additionally guarded by `!state.inventory.some(lot.id === eggLotId)` (`:421`). **Safe** within a day; one lot/day/herd.
- **Duplicate herd/chore/notice ids:** herd ids come from persisted high-water marks elsewhere; notice ids use `uniqueNoticeId`; chore stamps are per-herd. **Safe** for the persona path.
- **Integer eggs/head:** `dozens = Math.min(floor(stockUnits/12), floor(layingHead*0.08))`; `quantity = dozens*12` (integer); head checks are integer-safe (`buyLivestock` requires safe integer). **Safe.**
- **Rejection rollback:** all early rejections return `{ok:false, code}` without mutating state (`performSpeciesChore:282-314,352-404,465-470,498-506`); the dispatcher commits only a returned replacement state. **Safe.**
- **Direct-charge capacity bypass:** present as SC-03 — no `recordDirectHerdChore`, so the 8-chore phase cap/overtime is bypassed.
- **Repeat interval enforcement:** present as SC-02 — only same-tick dedup at execution.

## Repeatability over 365 days

- Chore calls are idempotent within a tick via `lastChoreId` + same year/day/phase; `collect_eggs` is once/day. Night notices dedupe by id. A second season path would write new `yearIndex` stamps, so no cross-year collision is evident. **Source-verified.**
- `advanceSpeciesChoresNight` is reached on every Night tick on both owner-only and hired-crew farms (stage 5). **Source-verified.**
- Guard paths fail safely: incompatible species, no cash, no live guard, withdrawal-blocked eggs, insufficient production all return specific codes without mutation. **Source-verified.**

## Technical support vs economic viability

**Technical support:** partially functional. All seven stages are exposed/reachable/executed/effective/observable/settled in current source for the in-scope chores, with the six defects in `findings-and-fixes.md` preventing a "fully functional" label (most materially: SC-01 paid no-op, SC-02 interval bypass, SC-04 ledger divergence).

**Economic viability:** **not established / not verifiable in this audit.**
- **Committed-artifact evidence (generic, not persona):** `docs/reference/scripted-year-baseline.json` records 113 paired fixed-seed lenses on seed `3`, with all reference attempts `profitable:false` and profit cents −23,045,970 / −27,508,202 / −16,597,981 (`lat.md/validity-evidence.md#Baselines`, `#Counterfactual lens harness`, `lat.md/scoring.md#NAV and counterfactual evidence`). These are dated, generic scripted-year results and do **not** establish this persona's profitability.
- **Source-derived arithmetic (not runtime):** at the opening 60-head layer flock, `collect_eggs` can draw at most `floor(60*0.08)=4` dozen/day = 48 units, worth `4*EGG_CENTS_PER_DOZEN` (catalog `eggs` base price, default 320¢/dozen if absent) = 1,280¢/day, against a 700¢/day egg-chore cost — a positive ~580¢/day seam **before** feed and other chore costs. This is an arithmetic bound on one seam only; it does not prove a 365-day persona profit and is labelled **source-derived arithmetic**, not runtime-probed.
- No fixed-seed dispatcher probe was run (operator authorization withheld), so no persona terminal NAV exists. Generic reference profitability cannot substitute (prompt §2/§3).

## Evidence matrix

| Claim | Class | Basis |
|---|---|---|
| Chore cash + egg lot + herd health reach ledger/NAV | source-verified | symbols above |
| Same-day duplicate egg lot refused | source-verified | `species-husbandry.ts:351-357,421` |
| Integer egg quantities | source-verified | `species-husbandry.ts:394-408` |
| 365-day persona terminal state / profit | not probed | no dispatcher probe |
| Generic reference seeds unprofitable | committed-artifact (not persona) | `docs/reference/scripted-year-baseline.json`, `lat.md/validity-evidence.md` |
