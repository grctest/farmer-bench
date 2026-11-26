# Stage 10 — Byproducts and manure

The daily tick produces the catalog's 0.5 kg/day/head of manure correctly and the invariant rejects negative stock, but the separate manure-storage seam maps `guardian_dog` through a fallback to the beef-cow baseline (25 kg/day/head), overstating dog manure by 50× and breaking the feed-in/manure-out mass balance outside the tick.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed | `manage_manure` application tools; no dog-specific manure action needed. | [S] |
| Reachable | Manure application requires `herd.manureKg > 0` (`registry/manure.ts:215-220`). | [S] |
| Executed | Tick accumulates dog manure; storage Night pass generates from calibrated baselines. | [S] |
| Effective | Tick value correct (0.125/tick × 4 = 0.5/day); storage value wrong (25/day). | [S] |
| Observable + recoverable | `dailyGenerationKg` exposed by `manage_manure` status (`registry/manure-storage.ts:74`) — would show the inflated value. | [S] |
| Settled + durable | Application credits bounded once-only via compliance records; stock checked non-negative. | [S] |
| Repeatable + economical | Repeatable; overstated generation inflates facility fill, not cash. | [S] |

## Full trace

- **Public tool / action + exact schema.** `manage_manure` / `manage_manure_storage` with `herdId`, `manureKg`, `acres`, `lotId`; fallback schema keys include `manureKg`, `herdId`.
- **Registration / availability predicate.** `manureToolEntries`, `manureStorageToolEntries`; gated on respective seams.
- **Handler.** `registry/manure.ts:200-220` validates finite positive `manureKg` and caps at `herd.manureKg`.
- **Engine mutation.** Tick: `manureKgPerHead: animal.daily_manure_kg_per_head / 4` (`livestock-tick.ts:1087`) → `updateLivestock` (`:294`). Storage: `dailyManureKg` (`manure-storage.ts:267-273`) → `manureForDays(calibratedSpecies(...), head, 1)`.
- **Scheduler / Night caller.** `advanceManureStorageNight` (`manure-storage.ts:290-300`) fills from `dailyManureKg`.
- **Persisted state + invariants.** `herd.manureKg` non-negative checked at `invariants-livestock.ts:265-273`; no duplicate-credit invariant across tick and storage, but storage uses a separate counter so no double-credit of the same kg.
- **Observation / alert.** `manureAlerts` feeds observation; `dailyGenerationKg` status.
- **Ledger / NAV settlement.** Manure application routes through soil amendments; no direct dog sale value.
- **Exact source symbols.** `manure-storage.ts:184-189,267-273,290-300`; `calibrated-livestock.ts:41-80,104-114`; `livestock-tick.ts:1087`; `livestock.ts:294`; `invariants-livestock.ts:265-273`; `registry/manure.ts:200-220`; `registry/manure-storage.ts:74`.
- **Evidence class.** [S]. Runtime not re-probed.

## Findings

GD-06 (50× manure overstatement in storage seam). Tick mass balance itself is correct. See `findings-and-fixes.md`.
