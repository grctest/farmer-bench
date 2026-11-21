# Stage 3 — Pivot A: add an enterprise mid-run

**Intended behavior (from docs).** After crops are established, register a new production seam — bees/pollination, poultry, or a small herd — while the crop domain stays alive. `lat.md/state-model.md#Core and extensions` / `#Active domains` define optional seams that activate from state presence; `lat.md/tool-catalog.md#Field and animals` and `lat.md/tool-domains.md#Bee and apiary actions` define the tool surface; `lat.md/invariants.md` is the fail-fast gate.

## What works now

- **No bootstrap dead end.** `buy_livestock` is ungated (`tools/livestock/livestock.ts:26`) and creates the first herd; `manage_bees action=establish` is ungated (`tools/livestock/apiary.ts:34`) and mints a colony; `manage_poultry register` works from a bought layer/broiler herd (`lat.md/livestock.md#Poultry lifecycle and hatchery`).
- **Real, additive state mutation.** Probe: `manage_bees establish` → colony `B-001` (value 20,000¢); `buy_livestock layer 10` → herd `H-001`. `activeDomains` grew `farm|livestock|machinery|storage` → `farm|livestock|apiary|bees|machinery|storage`.
- **Domain activation is state-driven, as documented.** `hasDomain`/`activeDomains`/`domainCapabilityMap`/`assertDomainCapabilities` (`engine/active-domains.ts:6-105`) resolve presence from optional arrays; `assertDomainCapabilities` is a diagnostic gate, not a registration step.
- **Systems never diverge.** The tick-system set is a pure function of rule/spatial options (`engine/systems.ts`, `engine/tick.ts:18-34,71-97`) and `createSession` freezes it (`runner/dispatcher.ts:290-317`), so an apiary that fills mid-run is ticked from run start. Probe: no `assertSameSystemSet` divergence or invariant throw after adding seams.

## What is broken or missing now

1. **Discovery is implicit.** A crops-only agent never sees state-gated `manage_livestock`, and the descriptions of `manage_bees.establish`/`manage_poultry.register` do not state the prerequisite chain (`tools/livestock/livestock.ts:17`, `tools/registry/poultry.ts`). Probe: only after buying did the herd tools become available. **Fix:** add explicit "first buy a layer herd / establish colonies" wording (S8).
2. **Entity-id collisions can fail the gate after an exit-and-readd pivot.** Herd ids use `H-${len+1}` and field ids `F-${len+1}` (`tools/registry/leases.ts:127`, `tools/registry/land-auctions.ts:29`) while sell/terminate tools remove entities; `assertUniqueIds` (`engine/state/invariants.ts`) rejects duplicates (S5). Notice-id collisions are FIXED via `core/ids.ts#uniqueNoticeId`, but entity ids are not.
3. **Cross-seam referential validators reject staged or post-sale states.** `assertApiarySeams` (`invariants-foundation.ts`), `assertApiaryContracts` (`invariants-livestock.ts`), `assertHousingInvariants` (`engine/housing.ts`) throw on seams whose field/colony/housing disappears. **Fix:** atomic entity+seam upsert and cascade cleanup (S5).
4. **No pre-pivot cost preview.** `DRY_RUN_DOMAINS` covers only machinery/labor/markets/finance (`lat.md/tool-domains.md#Dry run`), so apiary/livestock costs appear only post-commit (S6).

## Agent-facing guidance

Create the entity and its dependent seam in the same tool-bearing phase; do not sell a field that another domain's apiary/housing/enrollment record still references. After each add, verify `activeDomains` and read `get_herd_status` / `get_observation.readiness.herdCare` before adding more.
