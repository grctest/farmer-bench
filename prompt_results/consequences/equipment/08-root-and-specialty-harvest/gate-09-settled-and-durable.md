# Gate 9 — Settled and durable

Evidence class: `source-verified`.

## Settlement map (once-only and replay-safe)

| Event | Ledger accounts | Once / idempotency key | NAV | Source symbol |
|---|---|---|---|---|
| Root/beet harvest lot | no sale posting at harvest; inventory `valueCents` set | deterministic lot id `L-<orderId>` | inventory bucket counts `valueCents`; `computeNav` | `harvestToInventory` (`harvest.ts:828`), `applyHarvestCompletion` |
| Flower cut lot | cut labour `labor` debit / `cash` credit (or worker pay accrual); lot `FL-<orderId>` | harvest summary key `fieldId:cropId:yearIndex`; cut-labour posting key `crop:year:cut[:scope]` | inventory `valueCents`; `crop_sales` only on sale | `applyFlowerHarvestCompletion` (`crop-completion.ts:1385`) |
| Stone/fire/rock damage | `repairs` debit / `cash` credit | once per `field+day` stone roll; per `fireEventId` for fire; `repairLedgerOnceKey` for repairs | condition loss writes resale (NAV), plus cash cost | `crop-completion-harvest.ts` postHarvestLedger; `machinery-system.ts`; `machinery.ts#withRecomputedResale` |
| Repair | `repairs` debit / `cash` credit (dealer or yard labour); yard consumes `spare-parts` inventory and credits inventory | `repairLedgerOnceKey`; `hasLedgerOnceKey` before any state write; `ALREADY_SETTLED` | condition gain via `repairValueGainCents`; `computeNav` reads resale | `registry/machinery-repair.ts`; `machinery.ts:1090,1108` |
| Fire cleanup | `losses` debit / `cash` credit (4,500 c) | `machineFireCleanupOnceKey`; `settleMachineFireCleanupsAtNight` once | no NAV gain from cleanup | `emergency-response.ts:965` |
| Spill contain + clean | `losses` debit / `cash` credit (containment + base + L×rate) | `spill-cleanup:<machine>:<onsetTick>` and containment once-key | no NAV gain; deferred notice if cash short | `machinery-system.ts:2097` |
| Parts order | `repairs` (or shop account) debit / `cash` credit | single line per part; `MAX_PARTS_LINES`; arrival date | inventory/parts value | `shop.ts:179` |
| Flower cooler build | `structures` debit / `cash` credit (400,000 c) | unique structure + asset id; `structureRecordedSaleBasisCents` caps resale at cost | structures bucket; `infrastructureAssetNavValueCents` | `infrastructure-assets.ts:727` |
| Flower cooler operating | `utilities` debit + `storage` debit / `cash` credit | `flower-cooler-operating:<id>:<year>:<day>` | expense; no NAV gain | `infrastructure-assets.ts:828` |
| Florist settlement | `cash` debit / `crop_sales` credit | `onceKey = <year>:<crop>:<day>`; `ALREADY_SETTLED` | revenue reduces inventory | `flower-enterprise.ts:478` |
| Flower cull disposal | `losses` debit / `cash` credit (25 c/bunch) | inventory quantity consumed once; re-call returns `NO_SUCH_LOT` | inventory removed; no NAV | `flower-enterprise.ts:700` |
| Root cellar funding | `structures` debit / `cash` credit | one build per structure id; `fundRootStore` | structures bucket, cost basis | `storage-logistics.ts:380` |
| Machine sale/auction | `cash` debit + `machinery` credit (or gain/loss) | deterministic auction draw `machinery.auction` | resale/auction NAV once; no asset double count | `machinery.ts:2058`; `tools/registry/machinery-auction.ts` |
| Night fire loss | `losses` debit / `cash` credit (resale delta) | `machine-fire-loss:<eventId>` | condition write-down already in NAV | `machinery-system.ts#settleMachineFireLoss` |

## Invariants and replay

- `assertStateInvariants` (`state/invariants.ts:256`) runs at every validated tick and persisted read: it checks `finance.cashCents == ledger cash balance`, bounded records, unique ids, ledger balance, and `harvestSummaries` reconciliation.
- `runTick` (`tick.ts:83`) runs the system set once per tick; `applyCropWorkOrderCompletion` is a pure state function; a replayed order id is idempotent through `harvestSummaries` / deterministic lot ids / `once-key` ledger checks.
- Double hooks (field + work-order completion) rely on deterministic lot ids (`L-<orderId>`, `FL-<orderId>`) and `once-key`s; `applyHaulWorkOrder` shares this pattern.
- `postLedgerEntry` keeps double-entry balance; `postOnceKeyedLedgerEntry` / `hasLedgerOnceKey` guard retries.
- No code found in this scope that resets `condition`, `storageQuality` or `flowerQuality` on year rollover (see gate 5).

## Unverified

- No fixed-seed run was executed, so opening/closing hash equality and exact NAV deltas are not claimed as runtime facts.

## Verdict

**Functional** — each settlement posts once with an explicit key/guard and survives replay by design; source-level reconciliation and invariants are intact.
