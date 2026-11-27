# Stage 8 — Evidence and settlement

Persona step: decide whether per-domain coverage is live, observable and correct at settlement.

## Runtime probe method (label: runtime-probed)

Node 26 `--experimental-strip-types`, `globalThis.Bun` shim for catalog JSON I/O, `bun:sqlite` loader alias to a non-invoked stub; no Bun binary, provider or persistence calls. Seed `1`.

Observed (shared with the pivot audit):
- `buy_livestock` → `OK H-002`; `manage_bees establish` → `OK B-001`; `buy_machine` → `OK M-1`; `buy_land` → `INSUFFICIENT_FUNDS`.
- `activeDomains`: `[farm,livestock,machinery,storage]` → `[farm,livestock,apiary,bees,machinery,storage]`.
- `domainCapabilityMap` after pivot: no `bees` row; apiary/machinery/storage enabled and present.
- `get_observation`: `domains` matched; `opportunities:8` (cap is 8 at source); no `capabilities` slice.

Not runtime-probed: manure and aquaculture activation; full 365-day night automation effects; validator failure injection. Those rows in stage 6 are source-verified.

## Settlement assessment

Coverage is **not cosmetic**: invariants and opportunities are wired into real callers (`facade.ts`, `tick.ts`, `providers/prompt.ts`), and night rules produce real orders/notices. But the audit's strict per-domain contract fails in three places: bee capability/validator labelling, loose opportunity gates, and the absence of domain-conditional standing night effects in `runNightAutomations`. The observation cannot currently prove the contract to the agent.

## Fix priorities

See `findings-and-fixes.md`: (1) `runNightAutomations` domain-tagged effects or an observation `nightEffects` map; (2) add `bees` capability/validator; (3) tighten `digester`/`pond`/`bootstrap_machine` opportunity gates; (4) reconcile the opportunity cap (8 vs documented 4).
