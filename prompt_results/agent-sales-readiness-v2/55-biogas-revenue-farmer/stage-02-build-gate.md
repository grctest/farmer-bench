# Stage 2 - Build gate: do herd size and powerAvailable gate construction?

## Intended

`buildDigester` should refuse below the herd threshold and without power, and should book real capital.

## Source

`diversified-enterprises.ts#buildDigester` (`:1078-1210`):

- `DIGESTER_MIN_HEAD = 100` (`:262`); `head < 100` returns `SCALE_NOT_MET` with `requiredHead`, `currentHead`, `navDeltaCents` and `enablingTool: 'buy_livestock'`.
- `powerAvailable(state)` false returns `PRECONDITION_FAILED` with `reason: 'power_unavailable'`, `enablingTool: 'buy_automation'`, `secondaryEnablingTool: 'refuel_generator'`.
- One digester max (`ALREADY_BUILT`), cash gate (`INSUFFICIENT_FUNDS`), and duplicate once-key guard.
- Capital: `equipment` debit / `cash` credit 2,000,000c under `digester-capital:<lifecycle>`; decommission: `losses` debit / `accounts_payable` credit 200,000c under `decommission-book:<lifecycle>`.
- Structure created with `resaleValueCents = round(2,000,000 * 0.6) = 1,200,000`.

Tool: `build_digester` (`tools/registry/diversification.ts:325-345`) calls the engine with no caller inputs.

## Assessment

Works. The power gate is real when a power seam exists (`powerAvailable`, `power-system.ts:236`), and note that a default farm with no power seam is treated as fully available (`power === undefined => true`), so the gate only bites after an outage or once power state exists. That is the documented legacy behavior; worth knowing for the persona. No finding.

Runtime: not re-probed.
