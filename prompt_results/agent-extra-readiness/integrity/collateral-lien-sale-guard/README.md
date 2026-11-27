# Collateral lien sale guard farmer — readiness audit index

Scope: one narrow systems lens — **are pledged assets actually blocked from sale, and do covenant remedies move cash rather than only emit notices?** The audit runs fixed `--seed 1` dispatcher seasons, pledges an asset through the public tool surface, attempts sales through every market tool, files a lender package, breaches a live covenant, and inspects the cash/ledger effect through the lender harness and a 306-day season A/B. It does not audit broad farm profitability, compliance trees, livestock, or succession.

## Probe setup

All observed results are from actual `bun` runs through the repository's public tool surface; no value below was hand-authored. The working Bun is `/workspace/.tools/bun` (default `bun` is broken), every probe exported `FARMBENCH_DATA_DIR=/tmp/opencode/probe-integrity-14` (unique subdirectory per probe to avoid parallel lock conflicts), and no live model provider was invoked. Probe scripts were kept **outside** the repository at `/workspace/.opencode-probe-integrity-14/` so no code was modified; only this documentation folder was added.

Verification first:

```sh
export PATH="/workspace/.tools:$PATH"
export FARMBENCH_DATA_DIR=/tmp/opencode/probe-integrity-14
bun run farmbench smoke --seed 1
```

Probes actually executed (all `--seed 1`):

| Probe | Command / harness | Observed |
|---|---|---|
| Environment | `bun run farmbench smoke --seed 1` | `phasesAdvanced: 4`, `finalClock day: 2`, `stateHash e4f7b0d0…` |
| Orientation | `probe-orientation.ts` (createRun → createSession → `get_lender_status` + `buildObservation` + registry scan) | `covenantBreached: true` on day 1 (insurance), `statusDataKeys` has no pledge/lien key, `observationMentionsPledge: false`; 6 lender/pledge/lien tools registered |
| Pledge + sale A/B | `probe-main.ts` §B (`pledge_collateral` → `sell_spot` → `release_lien` → `sell_spot`) | `SALE_REQUIRES_LIEN_RELEASE` on a pledged lot and on pledged crop `corn`; after release the same sale returns `INVALID_SALE` (guard cleared) |
| Equipment bypass | `probe-main.ts` §B (`pledge_collateral utility_tractor_75` → `sell_machine`) | **sale `OK`, proceeds 316,958c, machine removed** despite an active pledge |
| Elevator/livelihood paths | `probe-main.ts` §B (`settle_elevator` on pledged lot); `probe-extra.ts` (`sell_product`, `sell_direct`) | elevator returns `NOT_AT_ELEVATOR` (never a lien rejection); `sell_product` and `sell_direct` both return `SALE_REQUIRES_LIEN_RELEASE` |
| Covenant harness, no package | `probe-main.ts` §C, cloned state, `clock.day=306`, `checkLenderCovenants` | `sameStateReference: true`, `cashDelta: 0`, no applications/notices |
| Covenant harness, package filed | `probe-main.ts` §C + `probe-ledger.ts` | cash 10,000,000 → **9,975,000c**; ledger postings 1 → 2, `POST-000002` debits `professional_fees` 25,000 / credits `cash` 25,000; `covenant_waiver:0`, `lender_cure_by:0:306`, `covenant_breach_open:0:insurance_maintained`, `lender_spread_step_up_pts: 1`, `COVENANT_WAIVER` notice |
| 306-day season A/B | `probe-main.ts` §D, `advance_one_day` ×306, with vs without `file_lender_package` | both at day 307 / 1224 ticks; cash **9,349,716c** (no package) vs **9,324,716c** (package) = exactly the 25,000c fee; `standingBand` WATCH vs RESTRICTED; waiver notice at Night of day 306 |
| Rate-step-up effect | `probe-extra.ts`, `borrowOperatingLine(1_000_000)` then `interestAccrualNight` with step 0 vs 1 | debt after one Night 1,000,329c vs **1,000,356c** (+27c interest); `finance.cashCents` unchanged in both — step-up is a debt-side ledger effect, not a direct cash debit |
| Duplicate-marker check | `probe-duplicates.ts` to day 316 | 1 breach marker, 1 waiver, 1 default — markers do not accumulate |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent can see about pledges, liens, covenants and remedies.
2. [Pledge](02-pledge.md) — filing lender documents and recording an un-released collateral pledge.
3. [Sale probe](03-sale-probe.md) — attempting to sell the pledged asset through each market tool.
4. [Lien guard](04-lien-guard.md) — `lienSaleGuard` live callers and which sales it actually gates.
5. [Covenant check](05-covenant-check.md) — `checkLenderCovenants`, live NAV, and breach detection.
6. [Remedy probe](06-remedy-probe.md) — `covenantRemedy` waiver fee and rate step-up cash/ledger effect.
7. [Settlement](07-settlement.md) — balanced posting, cash sync, step-up interest, and 365-day observability.
8. [Evidence and settlement](08-evidence-and-settlement.md) — fixed-seed season evidence and final verdict on the lens.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `sell_machine` has no `lienSaleGuard`; a pledged tractor was sold for 316,958c and removed from state.
2. **High** — 7 other sale paths (`sell_land`, `settle_elevator`, `sell_forage`, `sell_bulk_lot`, `sell_fish`, `sell_perennial_fruit`, and equipment auctions) never call the guard; pledged land/grain can leave the farm.
3. **High** — 3 of 7 published covenants (`capex_cap`, `no_new_debt`, `no_collateral_sale_without_consent`) have no writer for their input markers and can never breach on any tool-driven run.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/finance.md#Lender covenants and collateral:25-29`, `lat.md/finance-night.md#Lending and covenants:31-35`, `lat.md/land-water.md#Leases:13-17`, `lat.md/marketing-channels.md#Ecosystem markets:31-35`, `lat.md/tool-catalog.md#Money and risk:19-23`, `lat.md/tools.md#Observations:19-24`, `lat.md/invariants.md#Invariant hub:7-11`, `lat.md/enterprise-economics.md#Upkeep, insurance, and lending:19-23`.
