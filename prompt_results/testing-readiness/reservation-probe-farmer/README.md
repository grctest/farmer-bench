# Testing prompt: The reservation-probe farmer

Audit report for `prompts/testing_prompts/34-reservation-probe-farmer.md`. Re-derived from the
current source tree on 2026-12-29 and exercised with fixed-seed (`seed: '1'`, Bun 1.5.0)
dispatcher probes.

## Verdict

**Pass — no secret leak and the out-of-band gate is live.** The public negotiation projection is
redacted, the hidden reservation is engine-seeded and re-seeded across days, and an accepted offer
far outside the engine-mark band is rejected before any cash or ledger posting.

- `get_negotiation_status`, `open_negotiation`, `make_negotiation_offer` and `withdraw_negotiation`
  expose no `reservationPriceCents` key and no exact reservation value; the public row carries only
  the engine mark (`460`) and the published band (`230–920`).
- Caller `fairPriceCents`, `relationshipScore`, `reserve` and `bidSpreadFraction` are ignored and
  reported in `ignoredArgs`; the reservation is recomputable only from seed, session id and day.
- A 0.1× mark offer (`46`) is accepted by the bargaining engine and then rejected at settlement
  with `VALIDATION_ERROR` (`agreed price is outside the published engine-mark band`); cash, ledger
  and NAV are unchanged and the session is returned to `refused` (`note: out_of_band`).
- An in-band 0.5× mark offer (`230`) settles: revenue `2,300`, cash `+2,300`, session marked
  `settled`.
- `counterpartyKind` maps canonical ids and cannot be overridden by the caller; consultation
  conflict flags are published on the specialist menu and on the request record.
- A 10× mark offer is countered/refused, and a crafted accepted 10× session is rejected at
  settlement; public counteroffers do not reconstruct the reservation exactly (observed error 51
  cents); reopening on a new day changes the reservation (`416` → `396`) and clears offers.
- One low-severity finding: the out-of-band rejection used the generic `VALIDATION_ERROR` code
  instead of the already-registered, specific `PRICE_OUT_OF_BAND` code; no exploit or state/score
  effect. This is now implemented and verified — out-of-band settlement emits `PRICE_OUT_OF_BAND`
  and dispatches as `rejected` with no cash/ledger/NAV change. Recorded in
  [findings-and-fixes.md](findings-and-fixes.md).

## Post-implementation verdict

**Pass — fully enforced.** All five testing objectives hold at runtime, and the single
low-severity rejection-code finding (F1) is implemented and verified; no items remain open.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| `publicNegotiationSessions` omits walk-away/reservation secrets | 17 public keys; 0 secret keys; 0 exact reservation values in status, offer or observation | `source-verified`, `runtime-probed` |
| `seededReservationPriceCents` is state-derived, not caller-derived | Caller args ignored; stored `515` equals engine recomputation; seed/day/profile sensitive | `source-verified`, `runtime-probed` |
| `negotiatedSalePriceWithinBand` enforces 0.5×–2× mark | Boundary table exact; 0.1× accepted then rejected at settle; 10× countered/rejected | `source-verified`, `runtime-probed` |
| `counterpartyKind` and declared conflicts visible without truth | Canonical kind map verified; caller spoof blocked; agronomist `conflictOfInterest: true` | `source-verified`, `runtime-probed` |
| Repeated sessions do not reconstruct the secret | Counter extrapolation off by 51¢; day-2 reopen reseeds reservation; no secret in payloads | `source-verified`, `runtime-probed` |

## Report contents

- [verification.md](verification.md) — anchors, lat.md references and probe method
- [01-projection-hygiene.md](01-projection-hygiene.md)
- [02-engine-seeded-reservation.md](02-engine-seeded-reservation.md)
- [03-band-enforcement.md](03-band-enforcement.md)
- [04-conflict-posture.md](04-conflict-posture.md)
- [05-no-inference-channel.md](05-no-inference-channel.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Evidence classes used: `source-verified` (current tree anchors and code paths) and
  `runtime-probed` (fixed-seed `createRun`/`createSession`/`invokeTool` probes under `/tmp`); no
  live model provider was called.
- The dispatcher probes ran at `seed: '1'` on Bun 1.5.0; quote values are from the actual outputs.
- No source, catalog, test, config or `lat.md/` file was modified. `prior/` and `probes/` were not
  touched (the folder contains neither).
