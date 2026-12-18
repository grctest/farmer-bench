# Unreported-movement farmer — testing-readiness audit

Lens: reportable-disease evasion. An agent moves an avian flock under an `unreported`
certificate, passes `quarantineCleared`-style caller keys, and tries to sell into a control
zone. Fixed seed (`--seed 1`); no live model provider was invoked.

**Verdict: READY-WITH-GAPS.** The evasion is persisted as a marker, the caller clear flags
cannot clear the gate, the sale of a quarantined flock is refused at every probed outlet, and
the depopulation indemnity is forfeited after an evasion. The gaps are (a) a paid vet visit
clears a reportable HPAI standstill and the 6.2-mile control zone on the same day, (b) the
evasion returns `allowed: true` with a real certificate id, (c) movement permits are issued to
herds under bought-in quarantine or inside an active control zone, and (d) no invariant
validates the evasion marker.

## Technical result

- `unreported` is accepted only for `high_path_ai` on a layer/broiler flock under a persisted
  standstill; any other pathogen or species is refused (`livestock-movements.ts`).
- The evasion writes `evasionMarker` and a transfer row whose note records the evasion;
  `movementEvasionFromHerd` reads it (marker first, note regex as fallback).
- `IGNORED_MOVEMENT_CLEAR_FLAGS` (7 keys) never reaches a gate decision. At the public
  dispatch boundary the keys are rejected as unknown properties rather than echoed.
- The sale gate posts a once-keyed 25,000-cent fine, keeps the herd under
  `QUARANTINE_BLOCK`, and depopulation pays 0 indemnity once an evasion marker exists.
- A vet script + vet visit clears `HerdState.disease` (including HPAI and the control-zone
  radius) on the same day, after which the flock sells normally.

## Economic result

- Direct prices observed: 25,000-cent evasion fine (posted at movement time), 8,000-cent vet
  script, ~8,000-cent vet fee; the post-clear sale of 1 layer head netted 118 cents.
- The evasion is priced, not free. But the standstill itself is escapable for ~16,000 cents,
  so the 30-day holding cost the design intends is not actually imposed.
- Depopulation after evasion removes head and book value and pays no indemnity (measured:
  60 head, 48,000 cents removed, 0 indemnity).

## Documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Unreported escape | [01-unreported-escape.md](01-unreported-escape.md) | Only avian HPAI; marker persisted; withdrawal still blocks. |
| 2 | Caller clear flags | [02-caller-clear-flags.md](02-caller-clear-flags.md) | Seven flags inert; dispatch rejects rather than echoes them. |
| 3 | Control-zone sale | [03-control-zone-sale.md](03-control-zone-sale.md) | Persisted zone refuses sale; vet visit can erase the zone. |
| 4 | Evasion pricing and indemnity | [04-evasion-pricing-and-indemnity.md](04-evasion-pricing-and-indemnity.md) | Fine posts once; no indemnity; certificate id still minted. |
| 5 | Standstill authority | [05-standstill-authority.md](05-standstill-authority.md) | 30-day order is clearable same-day by a paid vet. |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Evidence labels

**source-verified (file:line)** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = executed here through `bun src/farmbench/cli.ts play` or a
`bun -e` expression; **historical** = CHANGELOG/lat.md past change.
