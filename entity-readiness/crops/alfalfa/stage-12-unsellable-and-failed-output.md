# Stage 12 — Unsellable and failed output

**Gate result:** Exposed ✓ · Reachable ✓ · Executed ✓ · Effective (partial) · Observable ✓ · Settled (partial) · Repeatable ✓ → **Partially functional** (ALF-02, ALF-04, ALF-11).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; `lat.md/marketing-channels.md#Forward contracts and collections`, `lat.md/crop-operations.md` are **committed-artifact** intent. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Failed stands are refused at harvest with `CROP_FAILED` and require terminate/replant | `tools/registry-work-order-harvest.ts:54-64`; `observe-alerts.ts:840-864` (`get_replant_advice`) | source-verified | Observable / recoverable |
| PHI violations downgrade a lot to `sample`; cracked grain and frost risk downgrade/factor value | `crop-completion.ts:883-904`, `:1122`, `:1148` | source-verified | Effective |
| Sprayed/wet grain above severe moisture is hard-rejected at `sell_spot` with enabling tool `manage_storage dry_batch` | `markets-tool-sell-spot.ts:304-326` | source-verified | Effective (grain only) |
| **`sell_forage` has no equivalent rejection: a 22%+ salvage bale is accepted and priced** | `engine/forage.ts#baleForage:461-485`; `tools/registry/markets.ts#sellForageEntry:450-512`; `catalog/data/grain-handling.json:213` | source-verified | **Effective ✗** (ALF-02) |
| **No feed-diversion or hard-stop seam for a graded alfalfa lot; `manage_forage budget` records head-day intent but does not consume graded `alfalfa` lots as feed** | `tools/registry-work-order-forage.ts:79-102`; `engine/forage.ts#setForageBudget`, `#forageCoverDays`; `engine/grazing.ts` | source-verified | **Effective ✗** |
| **`CONTRACT_FALLBACK_FACTOR=0.8` unreachable for alfalfa; no buyer-signed gate exists for the lot** | `engine/timing-curves.ts#CONTRACT_GATED_CROPS:797`, `#contractSettlementMode:813`, `#CONTRACT_FALLBACK_FACTOR:822`; `crop-completion.ts:953-955` | source-verified | **Effective ✗** (ALF-11) |
| `assertStateInvariants` prevents double-sale/negative quantities; lien guard blocks pledged lots | `engine/state/invariants.ts`; `engine/lender.ts#lienSaleGuard`; `markets.ts#sellSpotLot:654` | source-verified | Settled |

## Full trace

- **Public tool/action + schema.** `harvest_field` (rejects `CROP_FAILED`), `terminate_field`, `plant_field` replant, `manage_forage action:'budget'|'test'|'status'`, `sell_spot`, `sell_forage`, `settle_specialty_contract`.
- **Registration/availability predicate.** `TOOL_REGISTRY:380`; `sell_forage` validates product/quantity/lot/lien; `sell_spot` runs buyer-standing, lien and caller-price gates before pricing.
- **Handler.** `createHarvestWorkOrder` (`registry-work-order-harvest.ts:54-71`), `sellForageEntry` (`markets.ts:447-534`), `sell_spot` (`markets-tool-sell-spot.ts:88+`).
- **Engine mutation.** No lot is minted on refusal; rejected work remains recoverable via `activate_work_order`/replant; successful sale decrements one lot and posts one balanced ledger entry.
- **Scheduler/Night caller.** `scheduler/index.ts#runScheduler` and carry-over (`autoResumeDecision`); `markets`/`finance` night systems settle receivables.
- **Persisted state and invariants.** `stand.stage==='failed'`, `forage.lots[].depleted`, inventory lot quantity, ledger balance; `assertStateInvariants`, `assertForageState`.
- **Observation/alert.** `FORAGE_BALE_BLOCKED` notice keeps the windrow (`forage.ts#forageBaleBlockedNotice:563`); `get_replant_advice`, `manage_storage dry_batch` enabling tools; `ELEVATOR_REJECTED` for grain.
- **Ledger/NAV settlement.** One cash posting per sale; no mint for failed/rejected lots; `sell_forage` always posts at the RFV-derived price even for a wet salvage bale.
- **Source symbols.** `tools/registry-work-order-harvest.ts:54`; `engine/forage.ts#baleForage:447`, `#forageBaleBlockedNotice:563`; `tools/registry/markets.ts#sellForageEntry:441`; `tools/registry/markets-tool-sell-spot.ts:304`; `engine/timing-curves.ts#CONTRACT_GATED_CROPS:797`; `engine/state/invariants.ts`.

## Defects

ALF-02 (High), ALF-04 (High), ALF-11 (Medium). A rejected alfalfa lot cannot become cash twice, but a wet salvage bale can become cash at full RFV price, and no unsold-lot fallback or feed diversion exists.
