# Stage 4: Enterprise addition

Drive a concrete purchase such as `buy_livestock`, `manage_bees action=establish`
or `buy_machine`; does `activeDomains` grow from real state presence rather than
a config flag?

**Verdict: Functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | `buy_livestock` (`tools/livestock/livestock.ts:100`), `manage_bees` (`tools/livestock/apiary.ts:46`), `buy_machine` (`tools/registry/machinery.ts:820`) |
| Registration/availability | No `prerequisite` on the activation tools, so they are callable from an empty enterprise; phase `M/A/E` |
| Handler | `buyLivestock`, `invokeApiaryTool`, machinery buy handler |
| Engine mutation | Pushes herd/apiary/machine records into `state.livestock` / `state.apiary` / `state.machinery.machines` |
| Scheduler/Night caller | Not required for domain derivation; the next observation/dispatch reads the new state |
| Persisted state/invariants | Enterprise records are part of the persisted `FarmState`; `assertStateInvariants` validates them at the Night close |
| Observation/alert | `activeDomains` grows on the next `get_observation` |
| Ledger/NAV | Purchase posts cash/asset movement through the normal tool ledger path; not traced further here |
| Source symbol | `src/farmbench/engine/active-domains.ts#activeDomains`, `src/farmbench/tools/livestock/livestock.ts#buy_livestock` |
| Evidence class | source-verified |

## What works

- Activation is state-derived: `activeDomains` reads the same arrays the tools
  mutate, so a successful purchase grows the domain set with no separate flag.
- Buying a second enterprise appends another domain (for example livestock then
  apiary yields `farm, livestock, apiary, bees`).
- The `storage` domain grows from structures, `machinery` from the machine list.

## What is broken or missing

- Nothing in the activation path itself. The downstream capability check does
  not meaningfully validate the new domain (stage 3).

## Fix

None for this stage; see stage 3.
