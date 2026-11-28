# Stage 6 — Settlement

**Verdict: Effectively dormant at settlement.**

## Design intent

`lat.md/events-markets#Markets and risks#Events` expects extreme effects to flow into bushels, revenue and any disaster assistance.

## Traced caller chain

event → notice/asset loss → NAV; no crop factor path.

## What works (evidence)

- [source-verified] Catalogued events post ledger entries and notices when they fire.

## What is broken or missing for an AI agent (evidence)

- [runtime-probed] The dome never fires on seeds 1–3; even if armed, its severity band is not consumed by crop settlement.

## How to fix

- After the trigger/impact fixes, assert a seeded dome writes crop loss into cash/NAV and check disaster assistance where applicable.
