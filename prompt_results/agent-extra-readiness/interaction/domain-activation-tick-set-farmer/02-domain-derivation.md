# Stage 2 — Domain derivation

`activeDomains` must derive from real state presence, not from a config flag, and must grow through a live tool path.

## Intent (docs)

`lat.md/state-model.md#Active domains`: "`farm` is always active. Livestock activates on a non-empty herd, apiary and `bees` on colonies, machinery on the machine list, storage on structures, manure on a filed MMP's `initialFiledAt`, and aquaculture on pond count."

## Source-verified

- `src/farmbench/engine/active-domains.ts#activeDomains:11-35` implements exactly that list: `farm` always (`:12`); `livestock` when `state.livestock.length > 0` (`:13-15`); `apiary` and `bees` when `state.apiary.length > 0` (`:16-18`); `machinery` when `state.machinery.machines.length > 0` (`:19-21`); `storage` when `state.structures.length > 0` (`:22-24`); `manure` when `...compliance.manureManagementPlan.initialFiledAt !== undefined` (`:25-30`); `aquaculture` when pond count > 0 (`:31-33`).
- `hasDomain` (`:6-8`) delegates to `activeDomains`, and `activeEnterpriseDomains` (`:38`) is a pure alias, so there is one authoritative derivation.
- Live consumers: `observe.ts:2441` (agent view), `tools/registry.ts:722` and `runner/dispatcher.ts:1124` (tool gating), `observe-alerts.ts:1296` (alerts), `facade.ts:187,247` (state validation).

## Verdict

**Functional.** Domain activation is a pure projection of state; any tool that appends a herd/colonies/machine/structure/pond or files an MMP grows it immediately on the next observation. No config flag can fake a domain.
