# Roll, cancel and force-majeure farmer — agent-readiness audit

Lens: **priced rolls, spot buybacks and evidence-gated relief must pay published fees**.
Persona: an AI agent playing one fixed-seed (`--seed 1`) 365-day season through the public tool
surface, signing a forward, rolling it, cancelling another into spot, and filing a force-majeure claim
with and without evidence. No live model provider was invoked.

**Verdict: NOT READY.** All three published helpers have live registry callers, but none of the three
tools completes an end-to-end priced action in a dispatcher session on this checkout:

- `roll_forward_contract` is rejected at argument validation because its required-argument entry is
  the futures shape (`positionId`/`position`), not `contractId`.
- `cancel_forward_contract` and `claim_force_majeure` build states whose excused contract statuses
  (`cancelled`, `relieved`) the invariant hub rejects, so the dispatcher discards the result with
  `VALIDATION_ERROR / INVARIANT_VIOLATION`.
- A successful `file_force_majeure` would make the next Night emit the same `NOTICE-FORCE-MAJEURE-<year>-<day>`
  id from two different systems, failing notice uniqueness.

Only the minimum-price signing fee is a fully reachable `CONTRACT_FEE_BANDS` cash charge. HTA-lock,
basis-lock and deferred-pay storage bands are quoted but never settled; the roll/shortfall charges exist
in code but their tools cannot commit.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_contract_terms` exposes state, fee bands and claim status; the observation contract slice is gated by a counter no writer increments. |
| 2 | Outcome helpers | [02-outcome-helpers.md](02-outcome-helpers.md) | All three helpers have live callers; the excused-status predicate they feed has no consumer in the invariant owner. |
| 3 | Fee bands | [03-fee-bands.md](03-fee-bands.md) | Three of six bands never reach cash; deferred-pay storage helper has zero callers. |
| 4 | Roll | [04-roll.md](04-roll.md) | Handler would charge the 4c/bu roll fee, but the tool is unreachable (`positionId` required). |
| 5 | Cancel | [05-cancel.md](05-cancel.md) | Buyback spread and 12.5c/bu fee are computed and posted, then rejected by the invariant hub. |
| 6 | Force majeure | [06-force-majeure.md](06-force-majeure.md) | Evidence gate rejects unfiled/forged claims; a grant cannot commit, and a filing poisons the Night with duplicate notices. |
| 7 | Dispatcher probe | [07-dispatcher-probe.md](07-dispatcher-probe.md) | `--seed 1` play probe: 0 of 3 tools mutated state or posted a payable. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Only the min-price fee lands in cash; roll/cancel/relief values cannot land. |

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked list with exact fixes.

## Evidence labels

- **source-verified** — read in this checkout: file/symbol plus its live-caller chain.
- **runtime-probed** — executed here with the public `farmbench play --seed 1` dispatcher on this
  checkout (no provider, no test suite). The probe script is embedded in
  [07-dispatcher-probe.md](07-dispatcher-probe.md).
- **doc-published** — stated by the named `lat.md` page or README.
- **committed-artifact** — a committed file under `docs/` or `scripts/data/` (none relied on here).

No test suite, golden test or full 365-day scored season was run. The season-horizon conclusions are
traced from the Night settlement call chain (`market-system.ts:548` → `settleDueForwardContracts`)
and the dispatcher invariant gate, not from a full-year replay.
