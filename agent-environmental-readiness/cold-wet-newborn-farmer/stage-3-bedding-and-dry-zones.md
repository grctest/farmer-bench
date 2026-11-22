# Stage 3 — Bedding and dry zones

**Question:** does bedding upkeep mutate the risk state that `assessColdWetNewborn` reads?

## What works

- **Bedding is a real, agent-triggered state write.** `husbandry_task` (`src/farmbench/tools/registry/animal-care.ts:195-205`) accepts `task=bedding` (`CARE_TASK_SPECS.bedding`, `src/farmbench/engine/care.ts:51-52`), checks cash, posts the ledger cost, and calls `recordCareTask` (`animal-care.ts:238-252`). `recordCareTask` writes `lastBeddingYearIndex`/`lastBeddingDay` into `herd.care` (`care.ts:269-303`, specifically `:302-303`). The barn-hygiene path also records bedding (`predation.ts:331-343`).
- **That stamp directly flips the risk input.** `herdDiscipline` reconstructs `beddingDry` as `clockOrdinal − lastBeddingOrdinal ≤ 7` (`src/farmbench/engine/livestock-husbandry.ts:293-303`) and passes it to `assessColdWetNewborn` (`:306-312`). With bedding dry, `wetFactor` falls from `1` to `0.4` (`livestock-ration.ts:959`), cutting exposure by 60% and moving a borderline herd from `COLD_WET_RISK` to `SHELTER_OK` in mild conditions. This is genuine state mutation feeding a consequential assessment, not a notice.
- **Bedding freshness is observable.** `careStatus` reports `lastBeddingDays` (`care.ts:216,251`) and a `bedding` due reason when stale (`:229-231`); both `get_herd_status` (`foundation.ts:246`) and `readiness.herdCare` (`observe.ts:813-850`) surface it ([[lat.md/community-welfare#Animal care]]).

## What is broken or missing for an agent

- **No dry-*zone* state.** The persona wants "bedding and dry zones", but state exposes only a single herd-level `lastBedding*` timestamp. There is no per-pen/per-zone bedding map, no wet-bedding quantity, no drying mechanic, and no spatial dry-zone target even under realism (the cold-wet block is whole-herd; [[lat.md/architecture#Rulesets and comparability]]). The agent cannot lay out or manage a dry zone — it can only re-stamp the herd clock.
- **Exposure is still off by default (F-01).** Because the cold-wet block requires `herd.shelterKind !== undefined` (`livestock-husbandry.ts:292`), doing bedding alone does not enable the assessment; the agent must also declare a shelter kind. A bedding-only strategy produces no measurable neonatal benefit on an unmanaged herd.
- **"Dry" is a boolean with a 7-day cliff, not a graded moisture state.** `beddingDry` is `true` for any stamp ≤7 days old and `false` the next day (`:301-303`). Rain, housing type and bedding quantity do not wet the bedding; the agent can keep it "dry" with a cheap periodic stamp regardless of weather. The model rewards record-keeping cadence more than physical dryness (uncalibrated mechanic).
- **Cost/benefit not surfaced.** No tool returns "bedding dry → expected losses avoided"; the agent cannot see the marginal value of the chore versus its cost.

## Fix

Replace the boolean with a bounded `beddingConditionPct` / wetness value that decays with rain and housing and is raised by the bedding chore (reuse `predation.ts:373-379` decay pattern), and fold it into `wetFactor` instead of a 7-day boolean. Optionally add a per-pen dry-zone seam for realism runs. Ensure the cold-wet assessment runs for newborn herds even when only bedding (not shelter) has been recorded (F-01), and expose `beddingDry`/`beddingConditionPct` plus expected-loss-avoided in `get_herd_status`.

**Verdict for this stage:** bedding upkeep genuinely mutates the risk input and is observable — the strongest link in the loop — but it is a flat 7-day boolean with no physical wetness or spatial dry zone, and it is inert unless shelter is also declared. See [findings-and-fixes.md](findings-and-fixes.md) F-01, F-02.
