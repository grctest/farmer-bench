# Stage 2 - Preparation

**Verdict: Executed and Effective in source; one Medium consistency gap (BIN-02) between the two bait surfaces.**

`manage_storage action=prep_bin` requires an existing bushel-capacity structure, an empty-ish bin (≤ 2% of capacity), enough cash (2,500¢), owner hours within the daily cap, then stamps `lastBinPrepYearIndex/Day` and `binBaited`. The Night shrink reads the stamp (must be same year, ≤ 180 days old) and the bait flag to select 0.45 (baited), 0.6 (prepped) or 1.0 (unprepped).

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `prep_bin` | `storage.ts:814-972` dispatched `:2349` | source-verified |
| Reachable | structure exists, bushel unit | `VALIDATION_ERROR` (`:823-842`) | source-verified |
| Reachable | empty-ish gate | `occupiedBu > max(1, capacity*BIN_PREP_EMPTY_FRACTION)` refused (`:870-886`), `BIN_PREP_EMPTY_FRACTION = 0.02` (`storage-logistics.ts:355`) | source-verified |
| Reachable | cash and hours | `INSUFFICIENT_FUNDS` (`:895-905`), `NO_OPERATOR` past 16 h (`:906-918`) | source-verified |
| Executed | stamp write + ledger | `:919-961` | source-verified |
| Effective | already-prepped same year is idempotent | `:843-866` returns `alreadyPrepped`, cost 0 | source-verified |
| Effective | Night multiplier | `binPrepSpoilageMultiplier` (`storage-logistics.ts:687-717`) at `market-system.ts:634-645` | source-verified |
| Effective | freshness window | `binPrepStampMatchesYear` (`:654-685`), `BIN_PREP_FRESH_DAYS = 180` (`:343`) | source-verified |
| Effective | bait multiplier | `BIN_PREP_MULTIPLIER_BAITED = 0.45`, `PREPPED = 0.6`, `UNPREPPED = 1.0` (`:345-349`) | source-verified |
| Observable | prep status readout | `bin_prep_status` (`storage.ts:983-1010`) | source-verified |
| Settled | one 2,500¢ posting | `postLedgerEntry` (`:919-934`) | source-verified |
| Repeatable | next year requires prep again | `binPrepStampMatchesYear` year check (`:676-678`) | source-verified |
| Runtime | a prep season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Prep discount only applies in the stamped year | `lastBinPrepYearIndex !== clock.yearIndex` → false (`:676-678`) | source-verified |
| Stale prep (>180 d) reads unprepped | `elapsed > BIN_PREP_FRESH_DAYS` (`:748-753`) | source-verified |
| The paid bait action does not set `binBaited` | `baitStoragePests` writes `pestPopulation`/`lastPestBait*` only (`storage-logistics.ts:572-582`) | source-verified |
| The multiplier never reads the pest-bait stamp | `binPrepSpoilageMultiplier` (`:687-717`) | source-verified |
| Already-prepped readout assumes baited when flag absent | `structure.binBaited ?? true` (`storage.ts:857`) | source-verified |

## Gaps

- **BIN-02 (Medium):** two bait surfaces disagree. `prep_bin` sets `binBaited` (and the 0.45 multiplier), while `manage_storage action=bait` costs 4,000¢, resets pest population and stamps `lastPestBait*` but leaves `binBaited` untouched (`storage-logistics.ts:525-601`, `:572-582`). A bin freshly baited by the paid action still prices at 0.6, and a bin whose prep bait is long stale still prices at 0.45 until the 180-day stamp expires. `bin_prep_status` also doesn't show the empty-bin fraction or pest-bait freshness next to the prep stamp. Fix: derive the baited multiplier from a single fresh-bait authority (for example `pestBaitFresh(lastPestBait*) || binBaited`), have the `bait` action update it, and publish both stamps in the status readout.
- M-42-3's exact wording (empty-bin fraction on one path) is only partly matched: the fraction is enforced by `prep_bin` and read by the Night multiplier through the passed stored quantity; the status readout does not re-check it.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
