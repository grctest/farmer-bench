# Stage 7 — Profit and repeatability: avoided losses, disposal costs, second cycle

**Stage verdict: Not verifiable.** Source proves the mechanisms by which refusing a contaminated lot avoids health/condition/mortality loss and by which disposal/mitigation costs enter the ledger and NAV; it cannot prove a refusal-first persona is profitable on any seed. No fixed-seed dispatcher probe was run (operator instruction), so no runtime success claim is made.

## Evidence matrix

| Public tool / action | Registration & availability | Handler | Engine mutation | Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| `manage_livestock action=feed` (safe lot) | order 81 M/A/E | `feedLivestock` | debits lots, stamps seam | tick | reserves, feedLot | rejection codes | feed value haircut → NAV | `registry-livestock.ts#feedLivestock` | source-verified |
| `manage_livestock action=manage_feed_safety (dispose)` | followup registry | `feedSafetyFollowup` L1368-1403 | removes lot; `losses`/`inventory` posting | n/a | `inventory[]`, ledger | `valueCents` in result | NAV inventory bucket drops with lot removal | `registry-livestock-followups.ts:1368-1403`; `ledger.ts#postLedgerEntry` L150 | source-verified |
| `manage_storage action=dry\|aerate` | `storageToolEntries` M/A/E | `dryBatch`/`aerateStorage` | lowers moisture; posts cost | n/a | lot moisture | status | cost → ledger | `storage.ts:2385-2390` | source-verified |
| `mix_tmr` | order 598 gated livestock | handler | builds replacement lot; fuel/wear ledger | n/a | `inventory[]` | none for hazard | lot value → NAV | `inputs.ts:1093-1179` | source-verified |
| `end_day` / Night settlement | clock: night non-interactive | four-phase clock, 365-day horizon | Night systems run (market-system, agronomy, livestock tick) | `engine/clock.ts` | state committed per tick | notices | ledger close | `clock.ts#PHASE_WINDOWS` L20-49 | source-verified |
| `scoreFarmRun` | n/a (runner terminal) | NAV fold + outcome | none | n/a | opening vs terminal NAV | score breakdown | `profitCents = terminal.total - opening.total` | `scoring.ts#scoreFarmRun` L1291-1355 | source-verified |
| `assertStateInvariants` | commit/tick/snapshot | balance, cash, notice/lot checks | none | n/a | state validation | n/a | n/a | `state/invariants.ts#assertStateInvariants` L1232-1256 | source-verified |

## Avoided-loss mechanics (source-verified)

- Refusing a moldy/copper-toxic lot at feed time leaves herd health, condition and inventory unchanged (`FEED_HAZARD_REFUSED` returns original state, `registry-livestock.ts:730-745`). A second safe-lot feed then stamps a clean `feedLot`, preventing the Night downgrade (`livestock-tick.ts:1426-1462`).
- Avoiding the hazard keeps `feedQuality` at its normal factor and avoids `hazardHealthPenalty=2` / `hazardMortality=0.02`, so `nextHealthPct`, `conditionScore` and `head` are higher than the negligent path (`livestock-tick-helpers.ts:306-329,464`). Health/condition/head all price into NAV (`scoring.ts#collectRawSums` L771-779, L797-799).
- Disposal costs are real: `losses` expense increases and `inventory` asset decreases by `lot.valueCents` (`registry-livestock-followups.ts:1375-1385`), consistent with canonical write-offs (`bin-entry.ts:408-409`). Mitigation costs (drying fuel/wear, aeration) post through their own handlers.
- `scoreFarmRun` computes `profitCents = terminal.total - opening.total` with bankruptcy authoritative over a caller outcome (`scoring.ts:1297-1354`). NAV's inventory bucket is the sum of `state.inventory[].valueCents` plus herd feed reserves (`scoring.ts:771-779`), so both avoided head loss and disposal value flow into the same terminal NAV.

## Technical support vs economic viability

- **Technical support: supported with defects.** A second feeding cycle and safe-lot replacement are reachable within the 365-day/4-phase horizon; the ledger posts once per action and `assertStateInvariants` guards cash/ledger agreement and lot integrity across ticks. The open defects (FH-01 laundering, FH-02 assay not clearable, FH-03 silent notices, FH-04 hidden schema args, FH-05 missing copper write-off) limit reliability but do not block a correct screener from reaching terminal state.
- **Economic viability: not verifiable.** No fixed-seed 365-day dispatcher run was authorized. Source-only arithmetic cannot establish seed-1 (or any-seed) profitability for this persona, and generic reference profitability does not prove that refusal screens pay for themselves. Committed reference artifacts in `docs/reference/**` and `lat.md/validity-evidence.md` are dated evidence only (**committed-artifact**), not a current runtime result.

## Year boundary and durability

`advanceStoredCropQuality` and the Night shrink pass are keyed on `yearIndex*365+day` with last-processed ordinals to avoid double-posting across the year roll (`crop-quality.ts:1269-1295`; `market-system.ts:559`). Ledger posting ids use a monotonic `nextPostingSequence` (`ledger.ts#postLedgerEntry` L150) and `assertLedgerBalanced` rejects duplicate/reused ids (`ledger.ts:437-460`; `state/invariants.ts:1240-1256`). No hazard-specific year-boundary defect was found.

## Bottom line

Claim label for this stage: **source-verified** mechanics; **not verifiable** economics. No new finding.
