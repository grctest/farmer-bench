# Safe-integer quantity farmer — agent-readiness audit

**Lens:** every inventory quantity and money field stays a non-negative safe integer.
**Persona:** an AI agent playing one 365-day season through the public tool surface, buying and selling lots in kg, tonnes and hundredweight, converting units, and applying per-acre rates.
**Repo:** `/workspace/farmer-bench` (static audit of the checkout, read-only).

## Verdict

**CONDITIONALLY READY.** Money is safe-integer-clean end to end, and discrete/count/area quantities are swept by the invariant hub. Continuous mass and volume quantities are deliberately *fractional* and are **not** covered by the safe-integer invariant, so the prompt's premise ("every inventory quantity is a safe integer") does not hold for the majority of inventory units. Inside that intended design, two High defects break agent operations: `t` means two different masses in two live paths, and fractional `cwt`/`t` lots are minted but the sale gate refuses them (a dead end). A further seven Medium defects include unbounded `quantity` schemas, the hub's mass exemption, dust-lot accumulation, and a tonne-lot storage loss that rounds to zero.

## Method and evidence labels

- **source-verified** — read directly in this checkout; file/symbol and live-caller chain cited.
- **committed-artifact** — a checked-in reference artifact, read but not re-run.
- **runtime-probed** — none. Per the operator brief, no tests, benchmarks or season simulations were run. A Bun runtime is present in the environment but was deliberately not used.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Quantities reach the agent with units and money is suffixed in cents; one `pendingInputs` slice omits its unit. |
| 2 | Unit conversion | [02-unit-conversion.md](02-unit-conversion.md) | `t` is a short ton in post-harvest math and a metric tonne in root storage; plain converters never round. |
| 3 | Rate application | [03-rate-application.md](03-rate-application.md) | Planting seed and input orders require safe integers; fertilizer/lime rates produce fractional mass by design. |
| 4 | Money postings | [04-money-postings.md](04-money-postings.md) | The ledger is the strong point: positive safe-integer entries, overflow-checked balances, journal re-validation. |
| 5 | Guard invocation | [05-guard-invocation.md](05-guard-invocation.md) | `assertSafeInteger` is live in money code; `assertNonNegativeInteger` has exactly one caller, which exempts kg/lb/L. |
| 6 | Hub assertion | [06-hub-assertion.md](06-hub-assertion.md) | The hub runs on every tool commit but its integer sweep exempts all mass/volume lots; the per-tick summary tier is much thinner. |
| 7 | Long-season accumulation | [07-long-season-accumulation.md](07-long-season-accumulation.md) | Dust lots, fractional remainders and rounded-to-zero bin shrink accumulate silently over a year. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | A committed seed-1 scripted year completes, but no committed artifact exercises the mass-conversion paths and no dispatcher probe was authorized. |

All findings are ranked in [findings-and-fixes.md](findings-and-fixes.md): **2 High, 7 Medium, 6 Low**.
