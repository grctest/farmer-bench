# Consequence audit — sunflower (`sunflower`)

Source-only consequence analysis of neglected, delayed, mistimed, unharvested, or mis-stored sunflower. Fresh analysis against current source; prior reports treated as historical leads only.

## Overall verdict: Partially functional

All major neglect chains are now technically consequential and settled in pounds: Sclerotinia/head-rot is settled in-season for sunflower (shared `dry_bean_sclerotinia` profile), bird damage accrues exposure-driven loss with a grade cap, `fs25_boosted` pollination is live, and damp-seed self-heating spoils through shared oilseed gates. Remaining gaps are Low documentation/pinning guardrails. No Critical or High findings.

## Technical-support result: Functional

In-season disease via `src/farmbench/engine/pests.ts#sclerotiniaDiseasePressure` + `src/farmbench/engine/crop-quality.ts#sclerotiniaTimingGrade` in `src/farmbench/engine/crop-completion-harvest.ts` (sunflower branch verified live); bird loss via `src/farmbench/engine/wildlife.ts#birdDamagePctForExposure` folded into harvest quantity and a US No. 2 cap at ≥20%; pollination via `src/farmbench/engine/bees.ts#pollinationSensitivity` consumed by harvest quality; storage via `safeStorageMoisture`, `mycotoxinRiskIndex`, `siloHeatingRisk`, `advanceWetHoldingClocks`, `binSpoilageLossBu`, `binMixingSpoilageShare`; settlement in pounds at 25¢/lb via `settledLotPriceCents` → `buildSettlementTicket`.

## Economic result: Partially functional (not verifiable as profitable)

Pound-based settlement (2,200 lb/ac × 25¢/lb) posts exactly once with real hive/drying costs, but catalog provenance is `confidence: low` and no committed profitable-reference artifact exists. Evidence class: committed-artifact (absence).

## Run identity

Seeds 1, 2, 3; ruleset `standard`; observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days (730 days for year-boundary claims; `realism_v1` for pollination and head-rot weather seams). Runtime behavior NOT re-probed: no dispatcher probe executed, no tests/lint/typecheck/`lat check`/full checks/providers run.

## Evidence classes used

`source-verified`, `committed-artifact`, `historical` (prior audits as leads only). No `runtime-probed` claims.

## Gate summary

| Gate | Verdict | Key symbol |
|---|---|---|
| 01 Triggerable and reachable | Pass | plant/harvest/spray/store/hive orders; head-rot + pollination reachable |
| 02 Immediate and stateful | Pass | stand/head loss, pollination shortfall, lot in pounds |
| 03 Progressive and bounded | Pass | head-rot grade, shatter/bird, self-heating, integer pounds |
| 04 Propagating | Pass | shared Sclerotinia with dry_bean, header, bins, buyers |
| 05 Persistent | Pass | Sclerotinia pressure, seedbank, lot condition survive boundaries |
| 06 Observable and actionable | Pass | frost/head-rot/pollination/bird/self-heating alerts |
| 07 Recoverable at real cost | Pass | replant/spray/hive/drying/disposal, bounded + charged |
| 08 Valued and refused correctly | Pass | 25¢/lb pound truth; no bushel conversion |
| 09 Settled and durable | Pass | exactly-once ledger/NAV, replay-safe |
| 10 Repeatable and economical | Partial | two-year rotation terminates; economics externally sourced |

## Coverage caveats

Sunflower identity: GDD 6.7/38/1200, plant May 1–Jun 15 (opt May 10–30), harvest Oct 1–Nov 10, 2,200 lb/ac at 25¢/lb, 22,000 seeds/ac, stand 0.9, N 50 lb/ac, flags `row_crop`/`stubble_crop`/`pollination_dependent` (`fs25_boosted`)/`storage_sensitive`, water peak seed fill, rotation interval 2. Oilseed handling verified: safe storage 8–10%, test weight band 28–32 (settlement in pounds, not bushels). `CONTRACT_GATED_CROPS` is a backward-compatible alias in `timing-curves.ts`, not `specialty-contracts.ts` (link drift only).

## Links

- Gates: `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`
