# Stage 7 - Feedback

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Rows are state-derived on every build (obligations, scheduled items, contracts,
  policies, certifications, leases), so discharging an obligation removes or moves its row on the next observation without any separate acknowledgment.
- The observation is rebuilt per read and cached by state identity
  (`cachedObservation`), so a stale row cannot survive a committed state change.
- The nearest-first sort makes the update visible: the first row changes when the most urgent item is settled.

## What is broken or missing

- Because named rows are filtered to the -7 day floor, a paid row disappears for the right reason but an unpaid overdue row disappears for the wrong one (stage 5) - feedback is ambiguous.
- No "resolved since last phase" marker distinguishes paid from expired-out-of-window.

## Fix

- Keep overdue rows and mark their status (`pending`/`overdue`/`paid-this-phase`) so disappearance always means resolution.
