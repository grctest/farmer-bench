# Stage 5 - Nightly losses

## What works (source-verified)

- Every Night the tick settles fox takes (`headAfterFox`), disease mortality (SEIR at individual detail), parasites, heat and other causes through `settleMortality`, with movement records for each loss (`appendHerdMovement` kind `death`).
- Losses are attributed in a bounded notice with cents (line 960: "realized loss N cents (predation X, heat Y, parasites Z)") and a suggested enabling tool.
- Predation values are written down from book value through the shared remove/write-off path, so losses hit NAV.
- `predationRecoveryPath` lists disposal, protection, hygiene, treatment and a paid restock after an event.

## Gaps for an agent

- The realized loss is in a notice message, not structured observation data; an agent parsing the observation cannot sum predation losses by cause (Medium - the prompt's caveat).
- Kill versus injury is not distinguished in the persisted loss (only head), though the profile has separate probabilities (Low).

## Fix

Add a `predationLoss` structured block to the herd observation (`headLost`, `killHead`, `injuryHead`, `lossCents`, `cause`) sourced from the same settlement.
