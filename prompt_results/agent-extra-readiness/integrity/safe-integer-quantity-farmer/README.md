# Safe-integer quantity farmer — agent-readiness audit

Lens: every inventory quantity and money field stays a non-negative safe integer. Persona: an AI agent buying/selling kg, tonne and cwt lots, converting units and applying per-acre rates at a fixed seed.

**Verdict: NOT READY.** The invariant hub does require every inventory lot quantity to be a safe integer, and money helpers guard safe integers. But engine writers for continuous mass lots (kg/lb/L) deliberately store two-decimal fractional quantities, and `sellSpotLot` accepts fractional mass sales that leave a fractional remainder. The two contracts disagree: a legitimate mass action can be rejected by the hub (or the writers are unreachable). No runtime probe was possible here: the Bun runtime is not installed in this environment.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Reads publish quantities with units. |
| 2 | Unit conversion | [02-unit-conversion.md](02-unit-conversion.md) | t/cwt/kg conversions round half-even to integers. |
| 3 | Rate application | [03-rate-application.md](03-rate-application.md) | Per-acre rates convert and round before storage. |
| 4 | Money postings | [04-money-postings.md](04-money-postings.md) | Money is signed cents, safe-integer guarded. |
| 5 | Guard invocation | [05-guard-invocation.md](05-guard-invocation.md) | `assertSafeInteger`/`assertNonNegativeInteger` are used, but only some writes. |
| 6 | Hub assertion | [06-hub-assertion.md](06-hub-assertion.md) | Hub requires integer inventory quantity for every unit. |
| 7 | Long-season accumulation | [07-long-season-accumulation.md](07-long-season-accumulation.md) | Fractional mass remainders accumulate through partial consumption. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No committed probe; Bun runtime absent. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none: no Bun runtime is installed); **historical** = CHANGELOG/lat.md past change.
