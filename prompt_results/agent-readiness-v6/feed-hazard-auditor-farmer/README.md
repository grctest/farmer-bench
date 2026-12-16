# Feed-hazard auditor farmer — agent readiness audit (v6)

**Persona:** feed-safety screener. Edge is refusal: flag dangerous rations before health, condition and mortality compound.
**Assigned prompt:** `prompts/scenario-prompts/77-feed-hazard-auditor-farmer.md`

**Verdict: Partially functional.**
- Technical support: hazardous-lot refusal, assay-derived mold risk, health-factor and mortality wiring are live. Hazard-lot notices are not projected for every hazard class, the hazard-override arguments are not in the exported schema, and the feed-safety disposal path books an inverted entry while copper head loss posts no write-off.
- Economic result: **not established** (source-only).

## Audit basis
- Seed / ruleset / opening / horizon: documented `--seed 1`, `realism_v1`, default opening, 365 days; detail `individual` by default. No runtime probe.
- Docs: all non-test `lat.md` files (frontend out of scope), `README.md`, `CHANGELOG.md`.
- Source: `livestockToolEntries`, `storageToolEntries`, `inputsToolEntries` → `assessFeedHazard` / `feedHazard` / `feedSafetyAssay` → Night `advanceHerdForTick` → storage aging → observation → ledger/NAV → invariants.

## Stages
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Triggering | partially functional | [stage-2-triggering.md](stage-2-triggering.md) |
| 3 | Health cuts | fully functional | [stage-3-health-cuts.md](stage-3-health-cuts.md) |
| 4 | Condition and mortality | fully functional | [stage-4-condition-mortality.md](stage-4-condition-mortality.md) |
| 5 | Quarantine and replacement | partially functional | [stage-5-quarantine-replacement.md](stage-5-quarantine-replacement.md) |
| 6 | Mycotoxin path | fully functional | [stage-6-mycotoxin-path.md](stage-6-mycotoxin-path.md) |
| 7 | Profit and repeatability | not verifiable (economic) | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) |

## Findings (ranked; detail in [findings-and-fixes.md](findings-and-fixes.md))
| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| FH-1 | Medium | `FEED_HAZARD_LOT` has no alert projection, and hazard-lot notices are suppressed for damp, spoiled, wet-holding and copper-flagged lots | `src/farmbench/engine/livestock-depth.ts#feedHazardLotNotice` |
| FH-2 | Medium | `allowHazard`/`allowIncompleteRation`/`rationPolicy` are read by the feed handler but absent from the exported schema | `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` |
| FH-3 | Medium | `mix_tmr` launders hazard and quarantine labels into the mixed lot | `src/farmbench/tools/registry/inputs.ts#mix_tmr` |
| FH-4 | Medium | The feed-safety disposal posts an inverted ledger entry and copper-poisoning head loss posts no livestock write-off | `feedSafetyFollowup` (`registry-livestock-followups.ts`), `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning` |

Resolved / not reproduced: F1 (`FEED_HAZARD_REFUSED` with hazard/assay/enabling tool and unchanged state), F2 (`moldRisk` is max of assay and caller), F3 (`feedSafetyAction` in the provider key table and named in the tool description). See [verification.md](verification.md).
