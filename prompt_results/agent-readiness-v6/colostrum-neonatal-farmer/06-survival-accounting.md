# 06 — Survival accounting

Trace births, colostrum coverage, neonatal mortality, head/value changes, movement
records and sale eligibility through weaning.

Evidence class: **source-verified**.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | `get_herd_status`, `get_observation`, `manage_livestock action=wean`, `sell_product`/`livestockSaleGate`, `get_livestock_movements` | registry; source-verified |
| Reachable | herd with head; weaning requires weaned head ≤ live head | `weanFollowup` `:1498` — source-verified |
| Executed | Night tick births/deaths; `appendHerdMovement`; `weanFollowup` sets `weanedHead` | source-verified |
| Effective | colostrum coverage → `extraMortalityRate` → `mortalityDebt` → head loss; weaned premium enters NAV | source-verified |
| Observable | movement records (capped 256, earliest purchase preserved), `newbornHead`, `weanedHead` | source-verified |
| Settled | head loss writes off value (`livestockWriteOffEntries`); weaned premium via `totalWeanedHeadPremiumCents` in `scoring.ts:896` | source-verified |
| Recoverable | `WEAN_NOT_READY` when all eligible head already weaned; `DEADSTOCK_NOT_SALEABLE` when dead rows exist | source-verified |
| Repeatable | second birth cycle after year rollover (`resetColostrumForYear`, tick `:1621`) | source-verified |

## Trace

- **Births:** `recordHerdBirth` writes `newborns`; `parturitionLivestock`,
  `assistBirthLivestock` and the auto path all emit `movement.kind='birth'` via
  `appendHerdMovement` (cap `HERD_MOVEMENT_CAP = 256`)
  (`livestock-movements.ts`). `newbornHead` expires after 3 days in the tick
  (`livestock-tick.ts:1858–1866`); the persisted birth stamp (`lastBirth*`) is the
  authoritative clock.
- **Colostrum coverage:** `colostrumMortalityInputs` → `herdSufficiency`
  (`livestock-tick-helpers.ts:329`) → `settleMortality` (`:386`) into
  `extraMortalityRate` and `mortalityDebt`; `dailyMortality` also carries a
  (unused-by-live-caller) colostrum branch. Head loss reduces `head` and the
  herd's value via the value-scaling path (`valueCents` scaled on death).
- **Deaths:** fox raids, thermal, disease, deficiency and neonatal losses all fold
  into `headAfterFox`/`mortalityHeadLost`; `advanceHerdDetail` gets `deaths` and
  `stillborn` so per-head rows retire (individual detail).
- **Weaning:** `weanFollowup` (`registry-livestock-followups.ts:1498`) sets
  `herd.weanedHead` (incremented, capped to live head via `liveWeanedHead`);
  returns `weanedHead`, `premiumCents`, `premiumPerHeadCents`,
  `saleProductId` (`beef-calf` for beef, else the species product).
  `weanedHerdNavCents` = book value + `weanedHeadPremiumCents`;
  `totalWeanedHeadPremiumCents` sums herd + lot premium into scoring and
  observation (`scoring.ts:896`, `observe.ts:899`). `weanedPremiumCentsFromLot`
  consumes it proportionally as lots sell.
- **Sale eligibility:** `livestockSaleGate` (`livestock-sale-gate.ts:494`) is the
  single gate: clinical sickness → working-animal → arrival standstill → quarantine
  → material vector → standstill/control zone → withdrawal (`saleGateForHerd` over
  treatments **and** per-head rows) → deadstock → certificate → maturity (broilers).
  It exposes `weanedHead`, `weanedHeadPremiumCents`, `navCents`.
- **Durability:** `assertStateInvariants` (`invariants.ts:256`) runs at night close
  and snapshot; `assertLivestock` (`invariants-livestock.ts:514`) bounds reserves,
  health, sow head, vaccination, depth, milking stamps and colostrum/mineral
  numerics; `assertExpansionState` (`invariants-extra.ts:149`) covers extra seams.
  Note: `herd.treatments` is not bounded or id-uniqueness checked (CN-M); a
  duplicate `TRT-…` id is possible on same-tick, same-quantity copper doses.

## Outcome

Head/value accounting, movement records, weaning premium and sale gates are
**functional**. The neonatal mortality signal is real but small (see `07-profit.md`).
The unresolved durability gaps are the unchecked `newborns` field and the
unbounded/possibly-duplicated treatment array (CN-M, Low).

Open findings: CN-M.
