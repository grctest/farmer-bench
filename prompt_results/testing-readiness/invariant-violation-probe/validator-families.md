# Validator family index

Each family below records the guards that were exercised, the observed
rejection, and the exact code or exception returned. Evidence classes are
defined in [README.md](README.md).

| Family | Design docs | Primary source | Detailed report |
|---|---|---|---|
| Hub gate & attribution | `lat.md/simulation.md`, `lat.md/invariants.md`, `lat.md/error-model.md` | `engine/state/invariants.ts`, `engine/tick.ts`, `engine/facade.ts`, `persistence/snapshot-storage.ts` | [01-hub-gate.md](01-hub-gate.md) |
| Foundation / org hierarchy / machinery options | `lat.md/invariants.md`, `lat.md/machinery-labor.md`, `lat.md/state-model.md` | `engine/delegation.ts`, `engine/state/invariants-foundation.ts`, `engine/state/invariants-extra.ts`, `engine/machinery.ts` | [02-foundation-org.md](02-foundation-org.md) |
| Scheduler coverage & RLE caps | `lat.md/scheduler.md`, `lat.md/simulation.md` | `engine/scheduler/work-orders.ts`, `engine/scheduler/index.ts` | [03-scheduler-coverage.md](03-scheduler-coverage.md) |
| Ledger, money and units | `lat.md/finance.md`, `lat.md/state-model.md` | `engine/ledger.ts`, `core/money.ts`, `core/units.ts` | [04-ledger-money.md](04-ledger-money.md) |
| Livestock, waste and manure | `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/environmental-systems.md`, `lat.md/invariants.md` | `engine/state/invariants-livestock.ts`, `engine/housing.ts`, `engine/state/manure-invariants.ts`, `engine/state/invariants-waste.ts` | [05-livestock-environment.md](05-livestock-environment.md) |
| Active domains & tool prerequisites | `lat.md/state-model.md`, `lat.md/error-model.md`, `lat.md/tool-plumbing.md` | `engine/active-domains.ts`, `runner/dispatcher.ts`, `tools/tool-codes.ts` | [06-domains.md](06-domains.md) |
| Recovery and boundaries | `lat.md/error-model.md`, `lat.md/simulation.md`, `lat.md/tools.md` | `runner/dispatcher.ts`, `engine/facade.ts`, `core/errors.ts` | [recovery-and-boundaries.md](recovery-and-boundaries.md) |

