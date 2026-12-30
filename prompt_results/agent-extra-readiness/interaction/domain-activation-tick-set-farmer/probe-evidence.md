# Probe evidence (seed `"1"`)

All probes used `createRun({ seed: '1' })` and only the public dispatcher/session surface
(no hand-edited state). Scripts were run from the repository root with `bun`. They live outside
the report folder in `/tmp` to keep `probes/` untouched; the scripts are reproduced below.

## Probe A — dispatcher activation loop

```ts
// /tmp/probe-domain-activation.seed1.ts (condensed)
import { createRun } from '.../engine/facade.ts';
import { activeDomains } from '.../engine/active-domains.ts';
import { buildObservation } from '.../engine/observe.ts';
import { createSession, invokeTool } from '.../runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
// snapshot(): domains, session.systems names, session.expectedSystems,
//            bare buildObservation(state).systems, counts, cash
await invokeTool(session, 'get_observation', {});
await invokeTool(session, 'manage_bees', { action: 'establish' });
await invokeTool(session, 'build_fish_pond', { fieldId: 'F-001', acres: 40 });
await invokeTool(session, 'buy_machine', { equipmentId: 'planter_16row' });
await invokeTool(session, 'buy_livestock', { species: 'dairy_cow', head: 6 });
await invokeTool(session, 'end_phase', {});
await invokeTool(session, 'end_phase', {});
assertDomainCapabilities(session.run.state); // did not throw
```

Observed (excerpt):

| Step | `domains` | tick systems (13) |
|---|---|---|
| initial | `farm, livestock, machinery, storage` | `climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance` |
| after `manage_bees establish` | `farm, livestock, apiary, bees, machinery, storage` | identical |
| after 2 × `end_phase` | unchanged | identical |

Other codes:

| Call | Result |
|---|---|
| `buy_livestock { head: 1 }` | `BATCH_BELOW_MINIMUM` (min 6) |
| `buy_livestock { head: 6 }` | `OK` (domain unchanged; livestock already active) |
| `build_fish_pond { fieldId: "F-001", acres: 40 }` | `FIELD_NOT_OWNED` |
| `buy_machine { equipmentId: "planter_16row" }` | `TIER_NOT_QUALIFIED` |
| `buy_machine { equipmentId: "utility_tractor_75" }` | `DUPLICATE_EQUIPMENT` |
| `file_report { report_type: "mmp" }` | `PREREQUISITE` (below AU threshold) |
| `assertDomainCapabilities(grown)` | no throw |

Bare `buildObservation(state).systems` (no `systemNames` option):
before `[climate, events, scheduler, agronomy, livestock, aquaculture, machinery, labor, markets, finance]`;
after apiary `[... , apiary, ...]`; after ticks `[... , supplyShocks]`. It never matches the real
13-name set and changes with domain activation (finding F2).

## Probe B — engine tick-set invariance

```ts
// /tmp/probe-system-set-invariance.seed1.ts (condensed)
const namesBase = standardSystemNames(options);
const namesGrown = standardSystemNames(options); // grown state has apiary
const builtBase = createStandardSystems(options).map(s => s.name);
```

Output: `domainsBase = [farm, livestock, machinery, storage]`,
`domainsGrown = [farm, livestock, apiary, bees, machinery, storage]`,
`namesEqual = true`, `builtEqual = true`, `buildMatchesNames = true`,
`tickBase = 1`, `tickGrown = 1`, `driftThrows = true` (`assertSameSystemSet` rejects a missing
system), `capabilityThrew = false`, every capability row `enabledImpliesPresent = true`.

## Probe C — deterministic replays

```ts
// /tmp/probe-comparability.seed1.ts (condensed)
const a = await runSequence(true);  // manage_bees establish + 2 ticks
const b = await runSequence(true);
const baseline = await runSequence(false);
```

Output: `activatedDeterministic = true` (`94c1c68f…` both), `baseline = aeadc386…`,
`enlargedDiffersFromBaseline = true`, tick codes `["OK", "OK"]` in all three.

## Probe D — orientation surface

```ts
const obs = await invokeTool(session, 'get_observation', {});
// obs.data.domains, obs.data.capabilities, obs.data.systems, obs.data.opportunities
// envelope.availableTools
```

- `availableTools` (520) contains `manage_bees`, `buy_livestock`, `build_fish_pond`, `file_report`.
- After apiary activation `opportunities` includes `{ id: "bees", tool: "manage_bees" }` and
  sorting puts it near the front.
- Before activation, `visibleProfitOpportunities(state)` includes `{ id: "pond",
  tool: "build_fish_pond" }` even though the seed field is leased.
