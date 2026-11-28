# Stage 7 — Action

**Lens audit stage** of the stale-observation-farmer operational loop. Verdict: PASS — refresh/apply are real state-mutating actions..

## What works
- A stale reading can be refreshed with `order_imagery` (runtime probe returned `code: OK` after expiry) and a fresh reading can be turned into prescriptions with `apply_imagery_prescription`.
- Both tools settle cash/ledger state through the normal registered tool path.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `tools/registry/imagery.ts#imageryToolEntries`.
- runtime-probed: post-expiry refresh `code: OK`.

## Stage verdict
PASS — refresh/apply are real state-mutating actions.
