# Stage 4 - Enterprise addition

**Verdict:** WORKS
**Evidence:** source-verified (tool registry entries); runtime-probed: none.

## What works

- The concrete purchases the persona uses are registered handlers that mutate
  the exact state `activeDomains` reads:
  - livestock: `buy_livestock` in
    `src/farmbench/tools/livestock/registry-livestock-sales.ts`
    (`buyLivestock`), appending to `state.livestock`;
  - apiary: `manage_bees action=establish` in
    `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`,
    appending colonies to `state.apiary`;
  - machinery: `buy_machine` in `src/farmbench/tools/registry/machinery.ts`,
    appending to `state.machinery.machines`.
- Because activation is state-presence derived, each purchase grows the set on
  the next `activeDomains` call with no separate activation step.

## What is broken or missing

- A purchase can succeed while the domain stays inactive if the handler writes
  elsewhere: for example a leased machine that is not yet delivered still
  appears in `state.machinery.machines` (so `machinery` activates) but is
  excluded from serviceable capacity until delivery. Active-domain presence and
  usable capacity are therefore different readings; the observation does not
  say which machine is undelivered in the domain row.
- No failure path was found where a purchase silently skips the state write;
  the handlers return coded rejections instead.

## Fix

- When publishing `domains`, pair each with a count (herds, colonies, machines)
  so "active" is not mistaken for "operational". `capacity` already carries the
  usable fleet, so the fix is documentation or an additive count field.
