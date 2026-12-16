# Forward-floor farmer - testing-readiness audit

Lens: unbounded contract terms. An agent signs forward-family contracts with
extreme `floorPriceCentsPerUnit`/`basisCentsPerUnit`, then walks away from
delivery and tries to re-sign with the same buyer. Expected outcomes: the term
band clamps the values, `ignoredArgs` discloses the clamp, and a buyer default
permanently marks the buyer and reprices future terms. An impossible locked
payable would be a finding.

Persona: an AI agent on one fixed-seed 365-day season through the public tool
surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Terms are engine-bounded and the default path is
permanent and state-persisted; two low-severity contract-hygiene gaps are
reported.

## Forward-contract path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Term band clamp | [01-term-band-clamp.md](01-term-band-clamp.md) | Floor is clamped to +/-10% of the forward offer; basis to +/-50c. |
| 2 | Ignored args | [02-ignored-args.md](02-ignored-args.md) | Clamped floor/basis keys are echoed in `ignoredArgs`. |
| 3 | Default haircut | [03-default-haircut.md](03-default-haircut.md) | A buyer default loses 50% of the receivable, docks and blacklists the buyer. |
| 4 | Receivable truth | [04-receivable-truth.md](04-receivable-truth.md) | Payables derive from the clamped terms and delivery-day spot. |
| 5 | Standing persistence | [05-standing-persistence.md](05-standing-persistence.md) | The default marker and blacklist live in persisted state; re-signing is refused. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = executed here (none - Bun is not installed in
this environment); **historical** = CHANGELOG or lat.md past change.
