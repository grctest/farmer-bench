# Stage 4 — Settings and calibration

**Stage verdict: Partially functional.** The 180-day prep clock, 0.6/0.45/1.0 multipliers and 2500c/2-hour cost are persisted and consumed at Night. A second prep within the same year cannot reset an expired 180-day freshness window, and the paid `bait` action resets only the pest clock, not the bin-prep clock.

Persona: seed `gb-audit-2026` (analysis lens), standard ruleset, opening state, 365-day horizon. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| `BIN_PREP_FRESH_DAYS = 180`, multipliers 0.6/0.45/1.0, cost 2500c, hours 2 | `storage-logistics.ts:338-348` | source-verified |
| Prep stamp persisted (`lastBinPrepYearIndex`, `lastBinPrepDay`, `binBaited`) | `storage-state.ts#StructureState:18-25` | source-verified |
| Freshness arithmetic is year-scoped and absolute-day based | `storage-logistics.ts#binPrepStampMatchesYear:641-667`, `#binPrepFreshDaysRemaining:713-743` | source-verified |
| Multiplier consumed at Night; freshness decays from recorded day | `storage-logistics.ts#binPrepSpoilageMultiplier:674-704`; `market-system.ts:622-632` | source-verified |
| Prep writes stamp, posts one 2500c ledger line, debits owner hours, checks cash/16 h | `storage.ts#prepBin:822-987` | source-verified |
| Rebait is a reachable paid action (4000c) that resets pest clock only | `storage.ts:2361-2378`; `storage-logistics.ts#baitStoragePests:513-589` | source-verified |
| Caller cannot claim prep the state lacks | `storage.ts#binPrepStatus:989-1024`; `storage-logistics.ts#binPrepSpoilageMultiplier:684-703` | source-verified |

## Complete trace

- **Exposed.** `manage_storage` action `prep_bin`, `bait`, `bin_prep_status` (`storage.ts:2348-2404`) and `get_storage_status` are provider-visible (source-verified).
- **Reachable.** `prepBin` requires an existing bu structure that is empty-ish (≤2% of capacity, min 1 bu), cash ≥2500c and ≤16 worked hours that day (`storage.ts:827-926`) — source-verified. Freshly harvested/opening bin is empty, so this is reachable at opening.
- **Executed.** On success, `prepBin` posts `storage`/`cash` 2500c, writes the stamp and adds 2 owner hours (`storage.ts:927-986`) — source-verified; idempotent re-call in the same day/year returns `alreadyPrepped` with zero cost (`:851-874`). Dispatcher invariants post-invoke at `dispatcher.ts:1620` (source-verified).
- **Effective.** Night multiplier reads the persisted stamp; baited → 0.45, prepped → 0.6, absent/stale/cross-year/future → 1.0 (`storage-logistics.ts:674-704`; `market-system.ts:622-632`). Arithmetic: at day 1 prep, freshness reaches 0 at day 181 (`180 - elapsed`). (source-derived arithmetic)
- **Observable and recoverable.** `bin_prep_status` publishes stamp, baited flag, `stampMatchesYear` and intake rules (`storage.ts:989-1024`); `get_storage_status` publishes `prepFreshDaysRemaining` (`observe-views-slices.ts:145-148`). Insufficient cash returns `INSUFFICIENT_FUNDS`/`borrow_operating_line`; `no operator` returns `NO_OPERATOR` (source-verified).
- **Settled and durable.** Ledger debit and stamp persist on the same state write (`storage.ts:944-986`); invariant validates the stamp shape (`invariants.ts#assertBinPrepRecord:726-749`) (source-verified).
- **Repeatable and economical.** A prep stamps only its own year (`binPrepStampMatchesYear:659`); year 2 requires a fresh prep — source-verified. Within year 1 there is no re-prep path after day 181. Economics not probed.

## Gap

**GB-PREP-REFRESH (Medium).** `prepBin` treats any existing same-year stamp as `alreadyPrepped` regardless of elapsed days (`storage.ts:851-874`), so after the 180-day freshness lapses the agent cannot renew the 0.6/0.45 multiplier in that year. The reachable `bait` action posts 4000c but writes `lastPestBaitYearIndex`/`lastPestBaitDay` and `pestPopulation`, not the prep stamp (`storage-logistics.ts:513-589`). Fix and paired scenarios in [findings-and-fixes.md](findings-and-fixes.md).

Resolved since prior audit: "prep multipliers are dormant helpers" is resolved — `binPrepSpoilageMultiplier` has a Night caller at `market-system.ts:623` and a read caller at `observe-views-slices.ts:145`. Not re-reported as open.

Back to the [index](README.md).
