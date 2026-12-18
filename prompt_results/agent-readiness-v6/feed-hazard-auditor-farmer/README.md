# Audit index — The feed-hazard auditor farmer

**Prompt:** `prompts/scenario-prompts/77-feed-hazard-auditor-farmer.md`
**Strategy under test:** feed-safety screener — screen every ration and stored lot for hazards, quarantine suspect feed, refuse dangerous rations, and reformulate around the risk over one 365-day season, entirely through the public tool surface. The edge is **refusal**, not ration optimisation.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The core refusal path and the Night active-lot downgrade are live in current source (registry → handler → Night tick → herd health/condition/mortality → ledger/scoring → invariants), and the stored-grain/mycotoxin path is thoroughly wired to persisted lot truth. Four exposure/observability/recovery gates fail: `mix_tmr` launders hazard and quarantine labels into a fresh clean lot; `manage_feed_safety action=release` cannot clear a stamped `hazardAssay` and `dry`/`aerate` never clear it; `FEED_HAZARD_LOT` notices are suppressed for damp/spoiled/wet-holding/copper-flagged lots and have no alert/enabling-tool projection; and the opt-in arguments the feed handler reads (`allowHazard`, `allowIncompleteRation`, `rationPolicy`) are absent from the exported `manage_livestock` provider schema. Copper-poisoning head loss also posts no livestock write-off in the ledger.
- **Economic viability: Not verifiable.** This is a source-only audit (no tests, no dispatcher probe, no live model). Source proves the *mechanisms* by which refusing a contaminated lot avoids health/condition/mortality loss and by which disposal costs reach NAV; it cannot prove a refusal-first persona is profitable on seed 1 or any seed. The committed reference artifacts are dated evidence, not proof of today's behavior.

**Runtime behavior was not re-probed** (no fixed-seed dispatcher probe; no `bun test`; no live model provider), per operator instruction. Every claim below is **source-verified** against current `src/farmbench`, **committed-artifact** where a dated `lat.md/**` or `docs/**` artifact is cited, or **historical** where a prior-audit claim is discussed. No `runtime-probed` claims are made.

## Evidence header

| Item | Value used for this audit |
|---|---|
| Seed | `1` (persona example; **not executed**). Weather/seed streams are read-only source paths (`context?.seed ?? state.configId`), never probed. |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts:233`); `standard` differs on optional seams (e.g. disposal compounding, poultry HPAI draw) called out per stage. |
| Livestock detail | `individual` by default (`run-config.ts#resolveLivestockDetail` L128-140 returns `'individual'`); `herd`/`cohort` reachable only through overrides. The aggregate and individual Night paths share the hazard downgrade in `livestock-tick.ts#advanceHerdForTick`. |
| Horizon | 365 days / 4 phases per day (`core/calendar.ts`; `engine/clock.ts#PHASE_WINDOWS` L20-49: morning/afternoon/evening interactive, night non-interactive). |
| Opening scenario | FarmBench default opening farm from `engine/scenario.ts#buildStartingState`; herds carry `healthPct`, feed/water reserves, `feedLot`/`feedQuality` seams; public lot quarantine/hold is created by `manage_livestock action=manage_feed_safety action=hold`. |
| Evidence classes | `source-verified` (current files/symbols), `committed-artifact` (dated `lat.md/**`, `docs/**`), `historical` (prior-audit claims from the prompt), `runtime-probed` (none). |

## Stage documents

| Stage | Document | Stage verdict |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2. Triggering | [stage-2-triggering.md](stage-2-triggering.md) | Partially functional |
| 3. Health cuts | [stage-3-health-cuts.md](stage-3-health-cuts.md) | Partially functional |
| 4. Condition and mortality | [stage-4-condition-mortality.md](stage-4-condition-mortality.md) | Fully functional |
| 5. Quarantine and replacement | [stage-5-quarantine-replacement.md](stage-5-quarantine-replacement.md) | Partially functional |
| 6. Mycotoxin path | [stage-6-mycotoxin-path.md](stage-6-mycotoxin-path.md) | Fully functional |
| 7. Profit and repeatability | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Not verifiable (mechanisms source-verified) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, positive/negative regression scenarios, "Resolved since prior audit", and sub-items not reproduced.
- [verification.md](verification.md) — what was and was not executed, gate-by-gate matrix, symbol-to-claim map, evidence-class ledger.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| FH-01 | **High** | Open | `mix_tmr` accepts quarantined/contaminated component lots and emits a fresh `tmr-ration` lot with no `quarantined`/`hazardAssay`/moisture; quarantine can be laundered into a feedable lot. |
| FH-02 | **Medium** | Open | `manage_feed_safety action=release` clears `quarantined` but not the stamped `hazardAssay`; `dry`/`aerate` clear neither; `feedSafetyAssay` short-circuits on the stamped label, so a released contaminated lot stays refused. |
| FH-03 | **Medium** | Open | `FEED_HAZARD_LOT` has no alert/enabling-tool projection, and `feedHazardLotNotice` only fires on literal ingredient names — damp, spoiled, wet-holding and copper-flagged lots take the penalty silently. |
| FH-04 | **Medium** | Open | `allowHazard`, `allowIncompleteRation`, `rationPolicy` are read by `feedLivestock` but absent from the closed exported schema for `manage_livestock`. |
| FH-05 | **Medium** | Open | Copper-poisoning head loss reduces `herd.head`/`valueCents` but posts no `losses`/`livestock` ledger write-off (only the vet-cost posting exists). |
| FH-06 | **Low** | Open | `assessFeedHazard` MYCOTOXIN_RISK note claims dairy milk is dumped, but no dump gate consumes the feed-hazard seam; the effect is an indirect health/condition hit. |

Severity counts (open): **High 1, Medium 4, Low 1**; Critical 0. Resolved-from-prior-audit: 3 (F1, F2, F3). Prior sub-item not reproduced: 1 (feed-safety disposal "inverted ledger entry" — see findings-and-fixes.md § Not reproduced).
