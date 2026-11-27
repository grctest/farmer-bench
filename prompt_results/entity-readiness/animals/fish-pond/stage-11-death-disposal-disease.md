# Stage 11 — Death, disposal and disease failure

**Stage verdict: Not functional as a death/disposal loop.** Deaths reduce a survival percentage used at harvest, but no fish is removed from the pond at Night, no disposal cost is posted, no dead-fish inventory or receivable can exist, and water-quality/drought/disease collapse has no durable failure state beyond a health clamp.

## Evidence matrix

| Gate | Status | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Fail | No `dispose_mortality`, `treat_fish` or disease tool; only care and status | `crop-animal-expansion.ts:543-628` |
| Reachable | Fail | No state seam for dead fish or disposal | `FishPondState:148-163` |
| Executed | Partial | Nightly `survivalPct` decay is executed; integer deaths are not | `animal-enterprises.ts:374-378` |
| Effective | Partial | Lower survival reduces harvest weight and hence cash; health floor 30 and survival floor 40 cap the loss | `:375-378`, `:607-612` |
| Observable & recoverable | Partial | `POND_HEALTH_ALERT` and health/survival readouts; no disease or collapse notice distinct from low health | `:400-403`; `observe-alerts.ts:1125-1146` |
| Settled & durable | Fail | No disposal ledger posting, no receivable rejection for dead fish; collapse does not persist as a failure state | grep of `animal-enterprises.ts` finds no disposal posting |
| Repeatable & economical | Fail | Health always recovers with care (+10) and the nightly +3; no lasting disease consequence | `:369-372`, `:692` |

## Full trace

- **Public tool / exact schema.** `manage_fish_pond` (`action`,`pondId`) is the only health-adjacent action; `get_fish_pond_status` is read-only; `advance_aquaculture_night` is a read-only preview.
- **Registration / availability predicate.** Single entries; no mortality/disposal entries anywhere in the tool registry.
- **Handler.** `animal-enterprises.ts#advanceAquacultureNight:357-390` computes `mortality` and `survivalPct`; `#harvestFishPond:607` converts survival into saleable weight; no handler removes a death.
- **Engine mutation.** `survivalPct = clamp(prev*(1-0.005*(1+stress)), 40, 100)` (`:374-378`); `healthPct = clamp(prev+(cared?3:-2), 30, 100)` (`:369-372`). `fingerlings` copied unchanged (`:383-389`). No ledger call, no notice code for death, no inventory lot for carcasses.
- **Scheduler / Night caller.** `systems.ts#createAquacultureSystem:114-124`; `tick.ts:34,103`. No separate disease/pass consumption of pond state.
- **Persisted state + invariants.** Health/survival persist on the pond (`:158-159`); `assertExpansionState` (`invariants-extra.ts:164-178`) does not bound them, so only the writer clamps. No `deadStock`/disposal seam is declared in `state/types.ts`.
- **Observation / alert.** `POND_HEALTH_ALERT` when survival <70 or health <60 (`:400-403`); no `POND_MORTALITY`, drought or disease code. The health-alert message names the phantom `care_for_fish_pond` (`observe-alerts.ts:1143`).
- **Ledger / NAV settlement.** No disposal cost is posted anywhere for fish; `sellFish` only consumes `fish` lots with positive quantity (`animal-enterprises.ts:749-755`), so no dead-fish receivable can be minted by the shipped handlers (source-verified), but there is also no explicit ledger rejection to prove the guard exists.
- **Exact source symbols / evidence class.** `source-verified`: `animal-enterprises.ts#advanceAquacultureNight:357-405`, `#harvestFishPond:607-613`, `#careForFishPond:690-695`; `observe-alerts.ts:1125-1146`; `invariants-extra.ts:164-178`. `committed-artifact`: `lat.md/livestock-systems.md#Welfare and husbandry` documents `disposalCompoundCharge`/`DISPOSAL_COMPOUND_CAP_CENTS` for herds — no fish equivalent is called (grep). `runtime-probed: none`.

## Rollback / failure paths

A harvest attempted after a season-end event is refused only insofar as `harvestReady` and an active work order exist (`:586-606`); there is no explicit season-end or mortality-event rollback branch. A sale attempted after a mortality event simply has less inventory (`:749-755`). A water-quality collapse has no distinct state — it manifests only as lower health, which care can reverse in a few days (`:692`).

## Stage-specific findings

- **FP-04 (High)** — decrement integer `fingerlings` at Night, post a real disposal cost, bound health/survival in `assertExpansionState`, and add explicit mortality/season-end rejection codes.
