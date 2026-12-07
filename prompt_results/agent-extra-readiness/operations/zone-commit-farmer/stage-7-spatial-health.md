# Stage 7: Spatial health

Does the committed zone change spatial health as documented, once only?

**Verdict: Partially functional.**

| Trace field | Evidence |
|---|---|
| Tool/schema | `applyProportionalFieldEffect` (`zone-commit.ts:99-180`); `applyZoneDECommit` (`crop-zone-commit.ts:191-821`) |
| Registration/availability | both invoked from the scheduler advance loop (`scheduler/index.ts:1064,1084`) |
| Handler | C mutates residue/weed/P stratification/stone; D/E mutates zone stands, soils, spray damage, inventory, harvest log |
| Engine mutation | per-zone kernels (`applyFertilizerToZones`, `applySprayToZones`, `plantZone`, `harvestZone`, ...) |
| Scheduler/Night caller | `scheduler/index.ts`; whole-field completion is skipped for zoned C ops (`:2393-2399`) and zoned D/E ops (`:2463,2483`) to avoid double-count |
| Persisted state/invariants | `committedZones`, zone soils, stands, inventory |
| Observation/alert | `ZONE_COMPLETE` event; field/zone state via observation |
| Ledger/NAV | harvest creates inventory lots; inputs consumed |
| Source symbol | `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` |
| Evidence class | source-verified |

Once-only holds for C via the commit bit, and for D/E via the caller diff plus stand-state checks. `applySpilloverProducer` runs on every D/E commit (`crop-zone-commit.ts:980-1023`) and uses deterministic hash draws keyed by day and field, so repeated commits on the same day produce the same draw but can still accumulate pressure across zones. No invariant proves D/E exactly-once independently of the caller.
