# Stage 3 — Engine-authoritative gross

**Stage verdict: works; standing source risk.** **Evidence: source-verified.**

Intent: `lat.md/enterprise-economics.md#Ancillary income` and `lat.md/community-welfare.md#Community standing`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` with forged `rate` and `heads` beyond the offering cap; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Gross is `round(pricePerHeadCents × heads × standingFactor)` with no caller rate (`:490-492`). Committed artifact: none (F-04).
- Source symbols inspected: `engine/diversified-enterprises.ts:488-492` (standing factor `0.9 + standing/1000`, clamped 0.8–1.2), `tools/registry/diversification.ts:102-128`; `engine/ancillary-income.ts#ownerHourConflict` (`:88-95`, advisory on this path — F-01).

Caller rate cannot move gross, but the standing input is hard-coded to the first neighbour (F-03).
