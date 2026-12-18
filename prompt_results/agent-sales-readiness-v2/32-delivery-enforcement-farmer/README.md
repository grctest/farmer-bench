# Delivery enforcement - agent-readiness audit (v2 re-run)

**Prompt:** `prompts/sales-prompts/32-delivery-enforcement-farmer.md`
**Lens:** a run-level seam turns spot sales into delivery-required; default runs may silently settle direct.
**Persona:** an AI agent playing a full 365-day season through the public tool surface, one default `--seed 1` run and one delivery-enforced run, calling `sell_spot` in each and recording whether cash required a completed booking and haul. No live model provider was invoked.
**Re-run note:** this folder was produced again from the current checkout and replaces the earlier documents in place.

**Verdict: READY-WITH-GAPS (functional but materially inconsistent).** The delivery-required path is real when it is reached: `schedule_delivery` -> `haul_load` -> `settle_elevator` settled an identical 10 bu corn lot for 4,600 cents after 777 cents of freight, a missed window posted 800 cents of cash penalty and docked buyer standing 70 -> 63, and caller-supplied prices never moved cash. But the run-level authority `deliveryEnforcementEnabled` says delivery is enforced in every production run (`configId === 'standard'`), while `sell_spot` keeps a private `hasDeliveryInfrastructure` copy that says it is not - so the default `--seed 1` sale silently settles direct, echoes `deliveryEnforcementEnabled: false`, and drops `scheduleHaul` without an `ignoredArgs` entry. On the same state `settle_elevator` echoes `true`. The provider-facing `sell_spot` schema also omits `lotId`, `quantity`, `scheduleHaul` and `enforceDelivery`, so a schema-bound model cannot express the delivery controls at all.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | No delivery policy anywhere; the sales slice is pruned to nothing. |
| 2 | Flag source | [02-flag-source.md](02-flag-source.md) | State-derived; `standard` resolves true, but half the branches are phantom seams. |
| 3 | Sell branches | [03-sell-branches.md](03-sell-branches.md) | `DELIVERY_REQUIRED` exists; there is no separate DEFERRED sale branch; both are gated by a local flag. |
| 4 | Booking dependency | [04-booking-dependency.md](04-booking-dependency.md) | Book -> haul -> settle works end to end; enabling-tool chain and cost preview do not. |
| 5 | Settlement path | [05-settlement-path.md](05-settlement-path.md) | Cash posts only at settlement, never at the quote; two settlement paths disagree. |
| 6 | Default-run probe | [06-default-run-probe.md](06-default-run-probe.md) | Default run settles direct while the authority says enforced. |
| 7 | Evidence | [07-evidence.md](07-evidence.md) | Freight, miss penalty and standing are real; the miss-funds seam is dead. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Not cosmetic, but the default season never exercises it; no full-year probe was run. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list and exact fixes.

## Evidence labels

- **source-verified** - read in this checkout (file/symbol cited).
- **runtime-probed** - observed from a fixed-seed `--seed 1` dispatcher probe executed in this session (`createRun({seed:'1'})` -> `createSession` -> `invokeTool`), not from the test suite.
- **committed-artifact** - committed documentation/artifact.
- **historical** - past change described by docs (none used here).

No test suite, golden test or `bun test` was run; the probes are single dispatcher calls. A full 365-day season was not executed (compute constraint set by the operator) - the season-length paths are traced from live callers and the day-1 fixed-seed probes supply the runtime evidence. Probes did not write any repository file outside this folder.
