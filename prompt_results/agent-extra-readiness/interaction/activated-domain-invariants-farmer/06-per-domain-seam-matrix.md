# Stage 6 - Per-domain seam matrix

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

| Domain | Validator | Opportunity | Night effect |
|---|---|---|---|
| farm | WORKS - hub cross-cutting checks (`src/farmbench/engine/state/invariants.ts`) | WORKS - crop/sell/marketing levers (`PROFIT_OPPORTUNITIES`) | WORKS - finance/scheduler/markets tick |
| livestock | WORKS - `assertLivestock` (`invariants-livestock.ts`) | WORKS - `herd`, `dairy`, `poultry`, `wool`, `health` | WORKS - `createLivestockSystem` (`systems.ts:182-184`) |
| apiary | WORKS - `assertApiaryContracts` | WORKS - `pollination_contract` | WORKS - `createApiarySystem` (`systems.ts:185-187`) |
| bees | WORKS - same apiary validator (no own row) | WORKS - `bees` | WORKS - same apiary system |
| machinery | WORKS - unique machine/operator ids, infrastructure | WORKS - `bootstrap_machine` | WORKS - `createMachinerySystem` (`systems.ts:189-192`) |
| storage | WORKS - inventory seams, structure checks | WORKS - `storage` | WORKS - storage pest/spoilage Night paths |
| manure | WORKS - `assertManureStorageState`, mass conservation | GAP - no dedicated lever | WORKS - `advanceManureStorageNight` |
| aquaculture | WORKS - pond checks (`invariants-extra.ts:206`) | WORKS - `pond` | WORKS - `createAquacultureSystem` (`systems.ts:116-126, 188`) |

## What is broken or missing

- The manure row has no opportunity lever.
- `bees` has no capability row and shares apiary's validator and system; a matrix reader cannot tell whether bees is covered independently.
- Automation-rule coverage (stage 5) is narrower than the domain list even where the Night effect exists.

## Fix

- Add the manure lever; add a `bees` capability row; in the matrix distinguish "night effect" (domain system) from "standing automation rule" (asset capital) so the two are not conflated.
