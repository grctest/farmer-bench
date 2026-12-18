# Four-phase clock farmer — agent-readiness audit (source-verified re-run)

**Lens:** one crop year advances exactly **1460 ticks** in canonical system order, traced end to
end through the public tool surface and the 365-day season. The question is not whether the farm
is profitable; it is whether the exact-tick canonical clock is **live, observable and correct**.

**Persona:** an AI agent playing one fixed-seed (`--seed 1`) season through tool calls. It orients
with `get_observation`, steps the clock with `end_phase` / `advance_one_day` / multi-day `sleep`,
counts ticks at phase boundaries, and reconciles observed order against the documented windows.
No live model provider was invoked.

**Verdict: READY-WITH-ADVISORY-GAPS.** The load-bearing clock machinery is live and correct:
`TICKS_PER_CROP_YEAR = 365 × 4 = 1460` is the constant the engine steps by; `advancePhase` advances
exactly one tick per phase close; `CANONICAL_SYSTEM_ORDER` is enforced on every tick; each phase
boundary commits exactly once; and multi-day sleep walks the same phase cascade, so **no phase
commit is skipped** (the suspected seam is disproved). The remaining gaps are advisory or
edge-of-horizon: a published 40-round daily budget with no runtime reader, phase hour fields that
feed duration math but are not transition gates, a duplicated literal `1460` in the no-op driver,
a defensive gap in the horizon clamp, and no attempt-level artifact that counts the 1460 committed
phase records.

## Runtime probe status

Per operator instruction **no tests and no fixed-seed dispatcher probe were run**; runtime behavior
was **not re-probed**. Every finding below is backed by a live file/symbol caller chain traced in
the current checkout. Statements about what two `--seed 1` runs would observe are static
contracts, not executed results. Any prior report in this folder was treated as a historical lead
only; see **"Resolved / changed since prior audit"** in `findings-and-fixes.md`.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_observation` publishes year, day, phase, tick and date before any advance; no explicit in-year tick counter. |
| 2 | Tick base | [02-tick-base.md](02-tick-base.md) | `TICKS_PER_CROP_YEAR = 365 × 4 = 1460` is the engine's step unit; the no-op driver duplicates it as a literal. |
| 3 | Phase windows | [03-phase-windows.md](03-phase-windows.md) | Per-phase round budgets are enforced live; the 40-round daily total and the hour fields are advisory. |
| 4 | Canonical order | [04-canonical-order.md](04-canonical-order.md) | `runTick` validates and iterates the supplied systems in canonical order; exact set asserted every tick. |
| 5 | Phase commit | [05-phase-commit.md](05-phase-commit.md) | One `endPhase` = one tick = one committed phase record; no double or skipped commit. |
| 6 | Multi-day sleep | [06-multi-day-sleep.md](06-multi-day-sleep.md) | Sleep walks the normal cascade, so every intervening phase commits; one defensive clamp gap at/beyond horizon. |
| 7 | Comparability | [07-comparability.md](07-comparability.md) | Single forced ruleset, seed-addressed draws, exact system-set assertion; runtime not re-probed. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | V5 derives 1460 from the clock contract; no attempt artifact counts the committed phase records. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.

## Findings summary

| Severity | Count | IDs |
|---|---|---|
| High / Medium | 0 | — |
| Low | 4 | F1–F4 |
| Info | 2 | F5–F6 |

## Evidence labels

- **source-verified** — read in this checkout; caller chains traced in source.
- **committed-artifact** — a statement in `lat.md/**` or root `README.md`.
- **runtime-probed** — executed here. **None**: tests and dispatcher probes were forbidden.
- **historical** — the prior report in this folder, used only as a lead.
