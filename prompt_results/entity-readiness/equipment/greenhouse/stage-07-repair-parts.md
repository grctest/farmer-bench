# Stage 7 — Repair and parts

**Stage verdict: Partially functional.** Protected-cultivation structures are in `state.structures`, so `repair_structure` restores condition, recomputes resale from a stable full-condition basis and clears `stormDamagePct` only at full condition, posting parts/labour/cash once. However the prompt-named `repairStructureToolEntries` symbol does not exist (real export `repairToolEntries`), and the tool description never advertises protected structures (GH-07). There is also no climate-controller repair (stage 6) and no climate-disable path on disposal (GH-01).

Evidence class: **source-verified** unless noted.

## Evidence matrix

| Claim / mechanism | Exact symbol | Evidence | Gate |
|---|---|---|---|
| Protected structures exposed for repair | they are entries in `state.structures` (`protected-cultivation.ts:201-211`); `repair_structure` finds by `state.structures.findIndex` (`machinery-repair.ts:310`) | source-verified | Exposed |
| `repairStructureToolEntries` symbol | absent; real export `repairToolEntries` (`machinery-repair.ts:29`) | source-verified — **drift** | Documentation (GH-07) |
| Provider-visible, matching schema | `repair_structure` entry (`:300-303`) in `TOOL_REGISTRY`; fallback keys include `structureId|structure_id`, `conditionGain` (`input-schema-fallbacks.json`) | source-verified | Exposed |
| Repair restores condition + resale | `machinery-repair.ts:328-369` | source-verified | Effective |
| Clears storm damage only at full condition | `machinery-repair.ts:361-365` (`stormDamagePct: 0` when `repairedCondition >= 100`) | source-verified | Effective |
| Parts and labour post once | `applyEffects` single `repairs/cash` (+ `inventory` for yard parts) posting (`machinery-repair.ts:236-262`, structure path `:370-387`) | source-verified | Settled |
| Faulted greenhouse can reach repair | structure repair reachable via condition; climate-controller fault cannot be repaired (stage 6) | source-verified | Reachable (partial) |
| Second claim cannot mint condition twice | full-condition guard `STRUCTURE_AT_FULL_CONDITION` (`machinery-repair.ts:333-339`) | source-verified | Settled |
| Invariant coverage | `assertStateInvariants` checks structures via shop/infrastructure seams; no cross-check to `extendedSystems.protectedStructures` (`invariants-extra.ts:151-163`) | source-verified | Settled (GH-01) |

## Full trace

- **Public tool/action + exact schema:** `repair_structure` (`machinery-repair.ts:300`), domain `machinery`, phase `M/A/E`, args `structureId|structure_id`, `conditionGain` (default 20); generated closed schema from fallback keys (`input-schema-fallbacks.json`). Description (`:305`) lists barn/shed/bin/fence/water system, omitting protected structures (GH-07).
- **Registration / availability predicate:** `repairToolEntries` is spread into `TOOL_REGISTRY` via `registry.ts`; no `available`/`prerequisite`, so reachable in M/A/E; uniqueness guard `registry.ts:432-441`.
- **Handler:** `machinery-repair.ts:306-393` — resolve structure, validate `conditionGain > 0`, compute `repairedCondition = min(100, condition + gain)`, reject `gainApplied <= 0`, compute `costCents = round(resaleValueCents * gain / 100)`, reject `INSUFFICIENT_CASH`, build new structure object with recomputed resale and conditional storm/flood clearing, post one ledger entry.
- **Engine mutation:** `state.structures[index]` replaced (`:353-369`); `fullResaleValueCents` stabilised from basis (`:348-352`); `resaleValueCents` recomputed (`:356-359`); `stormDamagePct` cleared only at 100 (`:361-365`).
- **Scheduler/Night caller:** repair is synchronous tool mutation; no scheduler dependency. Storm damage that creates the repair need is posted by `events.ts:608-616` → `applyStructureWeatherDamage` (`infrastructure-assets.ts:343`).
- **Persisted state + invariants:** structure fields in `state.structures`; NAV basis read by `scoring.ts#structureNavBasisCents` (`:259`). Invariants do not tie the structure seam back to `extendedSystems.protectedStructures` (GH-01).
- **Observation/alert:** storm damage notice `STRUCTURE_STORM_DAMAGE` names `repair_structure` as recovery (`infrastructure-assets.ts:411-423`); `get_structure_status` (`registry/infrastructure.ts:222`) and `get_protected_structure_status` (`crop-animal-expansion.ts:173`) expose structure state.
- **Ledger/NAV settlement:** `applyEffects` posts `repairs` debit and `cash` credit once (`machinery-repair.ts:370-387`); `accountBalanceCents` recomputes cash; condition uplift raises NAV basis once.

## Seven gates

Exposed **partial** (works but symbol/description drift GH-07). Reachable **pass** for structures. Executed **pass**. Effective **pass** for structures. Observable **pass** (storm notice names enabling tool). Settled **pass** (single posting; full-condition guard). Repeatable **pass** (second claim at full condition rejected). Climate-controller repair **fail** (GH-02, stage 6).

Top findings: **GH-07 (Medium)**, **GH-02 (High)**, **GH-01 (Critical)**.
