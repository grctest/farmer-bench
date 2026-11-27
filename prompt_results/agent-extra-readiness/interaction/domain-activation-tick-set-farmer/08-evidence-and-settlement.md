# Stage 8 — Evidence and settlement (verdict)

Final determination for the "domains grow, tick systems fixed" lens.

## Evidence standard applied

**No `--seed 1` probe was run**: `bun` is unavailable in this shell, so no observed before/after domain or tick-system list is claimed. Findings are source-verified only.

## What works

- `activeDomains` derives from state presence (`active-domains.ts:11-35`) and is published in observation (`observe.ts:2441`).
- Public tools `buy_livestock`, `manage_bees`, `buy_machine` mutate the state predicates that activate domains.
- `createStandardSystems` and `standardSystemNames` depend on catalog/ruleset options only (`systems.ts:144-162, 165-230`); both are captured once per session (`dispatcher.ts:395-424`).
- `assertSameSystemSet` runs on each phase advance (`tick.ts:88` ← `facade.ts:317` ← `phase-advance.ts:105`).
- `assertDomainCapabilities` has live callers (`facade.ts:187,247,308`), so it is not an unpublished helper.

## What does not work

1. `assertDomainCapabilities` is a tautology and can never reject an enabled-but-unconfigured domain (F1).
2. The agent cannot see the tick-system set, only the domain list, so the invariant cannot be checked from the public surface (F2).
3. `expectedSystems` is captured once; a mid-session option change would go unnoticed (F3).

## Overall verdict

**The narrow systems lens passes.** Domain growth and tick-set invariance are both live and enforced in source; the capability gate and observability are the only weak seams.
