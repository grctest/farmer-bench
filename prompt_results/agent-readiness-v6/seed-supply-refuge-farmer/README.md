# Seed-supply and refuge farmer — audit index (64)

Persona: seed buyer whose edge is supply — deposits, refuge compliance, buffer
stock within caps, rerouting around supplier shocks/strikes, never breaching
trait stewardship. 365-day horizon, fixed seed would be `--seed 1` if probed.

## Verdict

- **Overall: Partially functional**
- **Technical support: Partially functional** (source-verified). Ordering,
  delivery, planting consumption and shock rationing are live end-to-end;
  refuge gating is dead and the stewardship recovery (`relicense_seed`) is
  unreachable through the public surface.
- **Economic viability: Not verifiable / not established.** No runtime probe
  was run (no operator authorization in this audit). Committed reference
  artifact is unprofitable on seeds 1–3 (`README.md:3`, committed-artifact)
  and does not prove this persona profitable or unprofitable.

Evidence classes used throughout: **source-verified** (read in current
`src/farmbench`), **committed-artifact** (dated committed files),
**historical** (prompt §6/post-remediation notes, leads only),
**runtime-probed** — none; runtime was **not re-probed**.

## Files

| Stage (§3) | Document | Gate summary |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Partial — quotes/on-hand/in-transit/ETAs visible; standing-adjusted fill and shock-strike draws not quoted |
| 2 Ordering | `02-ordering.md` | Mostly functional — prepaid, deposit/cancel, partial fill live; caller stock correctly ignored; 90% neutral fill surprises exact-quantity orders |
| 3 Refuge | `03-refuge.md` | **Not functional** — `refugeOrderGate` can never activate (M-64-2); planting-side check unreachable (M-64-3) |
| 4 Shocks | `04-shocks.md` | Functional — shocks enabled unconditionally via `catalogSystemOptions`; rationing revalidates pending orders; seeded strike/shock draws need session seed |
| 5 Caps | `05-caps.md` | Partial — per-order category caps enforced, cumulative on-hand+incoming cap is **not** enforced; persisted-stock seam is never written |
| 6 Stewardship | `06-stewardship.md` | Partial/High risk — saved/trait/germ lots mint and planting fines, but `relicense_seed` receipt is never written, so recovery is dead and each refused attempt re-posts the fine |
| 7 Profit | `07-profit.md` | Not verifiable economically — prepaid→inventory→NAV path is source-verified; persona profit over 365 days is not proved |

`findings-and-fixes.md` ranks findings with exact fixes and +/- regressions.
`verification.md` records method, symbol checklist, resolved-guard checks
(M-64-1, SS-01, SS-04 confirmed resolved source-verified; not re-reported open)
and limits (no bash/tests/lint/`lat check`/providers; `lat locate` returned no
matches, direct reads used instead).

## Top findings

1. **High — `relicense_seed` dead recovery + repeatable fine:** no writer of
   `seed_receipt:<lotId>` exists; planting/activation return the fined state
   and the dispatcher commits it, with no once-key on `postStewardshipFine`.
2. **Medium (M-64-2) — refuge gate never activates:** no programme in
   `SPECIALTY_PROGRAMME_TERMS` carries a `refuge` document, and signed-contract
   documents are the programme's own list, so `programmeRequiresRefuge` is
   always false.
3. **Medium (M-64-3) — planting refuge check unreachable in practice:** only
   runs when caller passes `refugePolicy='strict'`, and then delegates to the
   dead order gate above.
4. **Medium — neutral-standing 90% fill:** `inputAvailability` at score 50
   fills ~90% of any order; exact-quantity seed orders systematically short.
5. **Medium — caps are per-order, not cumulative:** on-hand + in-transit are
   displayed but never counted against `INPUT_STOCK_CAPS` in `placeInputOrder`.
