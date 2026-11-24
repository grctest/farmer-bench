# Stage 4 — Compounding (v4, seed 1)

**Partial fix, still-open (DS-01).** `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding:1152-1162` now enables compounding when `rulesetId === 'realism_v1' || state.extendedSystems?.enableDisposalCompounding === true` (`:1157-1159`). The new opt-in flag is a real comparability knob (`extendedSystems` field documented at `:41`), so a scenario contract can activate the tree on standard. However, `createRun({seed:'1'})` defaults to standard with the flag unset, so the default public run still returns state unchanged (`:1160-1162`): zero compounding notices and zero pathogen risk. The v3 suggested promotion into the standard Night set was not taken.

**Works when enabled.** The compounding model itself is intact: `disposalCompoundCharge` (`:1126`), cap/pathogen constants (`:1066-1078`), and a `DISPOSAL_COMPOUND` notice with a unique day id (`:1242` region, F-02 still fixed). The Night caller `disposalCompoundingNight` (`src/farmbench/engine/finance/lifecycle-night.ts:37`) is registered in `finance-system.ts:130`.

**Agent impact.** A standard seed-1 agent still has no compounding pressure to beat. Source-verified, runtime not re-probed; requires a ruleset/config decision, not a local constant.
