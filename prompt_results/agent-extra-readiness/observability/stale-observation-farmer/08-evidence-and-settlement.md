# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that freshness is distinguishable, or is the mechanic cosmetic?

## Intended contract (docs)

`lat.md/validity-evidence.md#Evidence over claims` and `lat.md/tools.md#Observations:19-25` frame evidence as observable state an agent can act on. The audit lens asks whether staleness signaling is live, observable and correct across a full season, not whether the farm is profitable.

## What works

- The full season runs and the signal is observable. `--seed 1` dispatcher walk reached `yearIndex:0, day:365, ticks:1456` (`ticksAdvanced: 1456`), and the stale alert was visible in `buildObservation` for every day it fired: `daysStaleAlertVisibleInObservation: 349` equals `daysWithStaleAlert: 349`.
- The fresh-reading action has a durable effect: `imageryStateStillPresent: true`, `finalOrderCount: 1`, and the VRI write from stage 7 persists into `water-rights.ts:871` settlement when irrigation runs. Freshness is therefore not purely cosmetic at the *action* layer.

## What is broken or missing for an AI agent

- **The staleness signal itself never changes a decision.** Over the year, `daysWithoutStaleAlert: 15` (all while the reading was still usable) and `daysWithStaleAlert: 349` (all after the prescription path was already `PRECONDITION_FAILED`). No work order (`finalWorkOrderCount: 0`) or settlement entry appeared because of the alert. The alert is advisory-only: it reports a fact the agent can no longer act on with that reading, exactly the suspected seam.
- There is no stored freshness evidence beyond the alert. `get_imagery_status` exposes `stale: count` only; the observation alert is a plain `event` with `severity:'low'`; and the order record's `confidence` is static across its life (stage 6). An auditor replaying the year cannot see *when* the agent first could have known the reading was going stale.
- The one enabling path that would let the agent act earlier is broken in the live tree (F2), so in practice the season cannot demonstrate a successful "see freshness warning → refresh → apply" loop without the probe-only workaround.

## Fix

1. Implement the pre-expiry alert and enabling-tool payload from stages 4–5, then re-run this 365-day walk and assert `daysWithPreExpiryWarning > 0`, `daysStaleAlertVisibleInObservation === daysWithStaleAlert`, and at least one `order_imagery` → `apply_imagery_prescription` round-trip after a warning.
2. Persist a per-order freshness timeline (ordered day, expiry day, first-stale day, refresh action) in the imagery state and expose it via `get_imagery_status`, so the season leaves auditable evidence rather than only a low-severity notice.
3. Fix F2 so the enabling tool is reachable in a clean `--seed 1` season, then record a fresh reference walk with no probe workaround.

## Evidence citations

`src/farmbench/engine/imagery.ts#imageryAlerts:296-314`; `src/farmbench/engine/observe.ts:949`; `src/farmbench/tools/registry/imagery.ts#get_imagery_status:68-91`; `src/farmbench/engine/water-rights.ts:871`; `--seed 1` probe fields `stage8` (`endClock`, `ticksAdvanced`, `daysWithoutStaleAlert`, `daysWithStaleAlert`, `daysStaleAlertVisibleInObservation`, `finalWorkOrderCount`, `finalAlertCount`, `imageryStateStillPresent`).
