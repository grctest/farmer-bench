# crop protection SKUs — compact stage/gate matrix

Evidence class for every row below: **source-verified** (current `src/` and `lat.md/`); no runtime probe, no committed-artifact profitability claim. Gates: E Exposed · R Reachable · X Executed · F Effective · O Observable/recoverable · S Settled/durable · P Repeatable/economical.

| # | Stage | E | R | X | F | O | S | P | Result |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Identity and catalog | pass | pass | pass | pass | pass | pass | pass | fully functional |
| 2 | Purchase and inventory | pass | pass | pass | pass | pass | pass | pass | fully functional |
| 3 | Application mechanics | pass | pass | pass | partial | pass | pass | pass | partially functional |
| 4 | Best and worst use | pass | pass | pass | pass | pass | pass | pass | fully functional |
| 5 | Enterprise interaction | pass | pass | pass | pass | pass | pass | pass | fully functional |
| 6 | Observation and alerts | pass | pass | pass | pass | pass | pass | pass | fully functional |
| 7 | Failure modes and recovery | pass | pass | pass | pass | pass | pass | pass | partially functional |
| 8 | Profit, invariants, repeatability | pass | pass | pass | pass | pass | pass | not verifiable | not verifiable |

Stage 3 loses F because the specific `LABEL_RATE_EXCEEDED` gate is keyed to a rate spelling the provider surface does not advertise (CP-1); an over-rate pass is still refused as `LABEL_VIOLATION` by `createSprayWorkOrder`. Stage 7 loses S-grade clarity because expired-stock override is self-approved (CP-2). Stage 8 cannot be verified without a dispatcher probe and is reported as source-only bounds.

See the per-stage documents for the complete handler → engine → scheduler/Night → observation → ledger/NAV → invariant trace and evidence matrices.
