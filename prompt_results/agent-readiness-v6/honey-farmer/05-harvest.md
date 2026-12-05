# 5 Harvest — lot creation vs advisory extraction

Evidence: source-verified. **Two High defects in this stage.**

| Action | Exact source | Mutation |
|---|---|---|
| `harvest` | `registry-apiary-harvest.ts#harvestApiaryHoney:62` — **Evening only** (`:68-74` else `VALIDATION_ERROR requiredPhase:evening`); routed `registry-livestock-bees.ts:272` | Excludes pollination-rented colonies (`:75-82`); withdrawal colonies → `LABEL_VIOLATION` (`:83-105`); capacity `harvestCapacity:153` (booked seams or farm defaults `DEFAULT_EXTRACTION/STORAGE_CAPACITY_KG`); `quantityLb = floor(kg×2.2046)` integer lb (`:162`), non-positive → `INSUFFICIENT_INVENTORY`; grade = worst of state-derived entry grades/storage (`:216-253`, caller grade args listed in `ignoredArgs:207-215,383-385`); lot `HNY-<y>-<d>-evening-<ledgerLen+1>` (`:202`), colony honey reduced by harvest fraction (`:261-284`), inventory+ledger inventory/livestock_sales + labour/cash (`:317-331`), chain audit (`:332-363`) |
| `extraction`/`extraction_plan` | `manageBeesExtraction` (`registry-livestock-bees-actions.ts:1416`) | **HNY-V6-03:** no phase gate in handler (only `beeChoreBlocked` worker check `:1448`); with `quantityKg>0` debits colony honey pro-rata + posts labour, returns `mintsLot:false, enablingTool:'manage_bees action=harvest'` (`:1498-1499`) — correctly labelled, wrongly timed: a morning extraction destroys saleable honeyKg with no lot. Without quantityKg: advisory quote only (`:1435-1447`) |
| `grade`/`honey_grade` | `manageBeesGrade:1371` | read-only, state-derived (`honeyGradeFromHiveState`), caller grade keys → `rejectedCallerGradeArgs` (`:1376-1413`) |
| `storage`/`dry_storage`, `clean_storage` | `manageBeesStorage` (re-export `:1572`), `manageBeesCleanStorage:1505` | storage revalues/charges (1200c clean), never prices sale |
| `forage`/`forage_report`, `standing`/`buyer_standing` | `manageBeesForage:1574`, `manageBeesStanding:1657` | forage read-only (weather state-derived when tMaxC absent); standing: caller counters reported `rejectedCallerStandingArgs`, sale re-derives — but persisting branch can store caller counters (HNY-V6-05) |

**HNY-V6-01 (High):** harvest labour wage/crew are caller args: `hourlyWageCents` clamped 0..10000 default 1800, `crewSize` 1..10 (`registry-apiary-harvest.ts:180-192`); cost = hours×wage×crew (`apiary-quality.ts#extractionLabour:181-203`, wage `Math.max(0,…)` `:194`). `hourlyWageCents:0, crewSize:1` → lot minted at 0c labour. Same pattern in extraction (`bees-actions.ts:1430-1434`, wage unbounded below in helper).

**HNY-V6-02 (High):** (a) Repeat harvest same evening: handler recomputes capacity from *remaining* honey each call, mints a new lot id from ledger length, and chore wrapper only adds overtime fee after cap (`registry-livestock-bees.ts:90-165`) — extraction/storage daily capacity can be exceeded by splitting harvests. (b) When capacity binds, handler still mutates (lot minted, colonies debited) but returns code `CAPACITY_EXCEEDED` (`:366-369`); dispatcher commits `result.state` regardless of code (`dispatcher.ts:1691`, invariant check `:1673`), so agent sees failure for a succeeded partial harvest and a retry compounds (a).

Verdict: **Partial — not fully functional** until HNY-V6-01/02 fixed.
