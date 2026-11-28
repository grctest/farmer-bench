# Stage 8 — Evidence and settlement

**Lens audit stage** of the deadline-horizon-farmer operational loop. Verdict: PASS — deadline foresight is live, observable and correct..

## What works
- `--seed 1` full-year probe: opening deadlines at 0/14/29/30/59/343 days; later snapshots show lease, insurance and compliance deadlines within their action windows, all with enabling tools.
- `lat.md/finance.md#Obligations, tax, and bankruptcy` updates `Observation.cashFlow` from the same items.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- runtime-probed: six `--seed 1` snapshots via `get_observation`.
- committed-artifact: `lat.md/finance.md#Obligations, tax, and bankruptcy`, `lat.md/tools.md#Observations`.

## Stage verdict
PASS — deadline foresight is live, observable and correct.
