# Elevator settlement ticket farmer - agentic readiness audit

Prompt: `prompts/sales-prompts/30-elevator-settlement-ticket-farmer.md`
Lens: inspection defects, bin mixing and dockage adjust the ticket; the live path and the published helpers must agree.
Setup: FarmBench `realism_v1`, standard opening, seed `1`, 365-day horizon (probed where noted).

## Verdict

**Partially functional.** The `settle_elevator` tool is registered, dispatcher-routed, engine-priced, and its ticket reconciles exactly to posted cash (probe: ticket net == cash delta in every successful case). But the loop is not agent-ready: the sales observation slice is pruned to nothing on every default run, the named `spot_elevator`/`elevator` receiving queue is permanently 100% booked by NPCs, buyer standing is applied twice at settlement, and several published elevator helpers (including `elevatorSettlementCents` and `binMixingDockageCents`) have no live caller.

- Technical result: the settlement handler executes and posts a balanced, reconciled ledger entry; the persisted settlement record survives the Night pass.
- Economic result: a fixed-seed settlement moves real cash (`+436,912c` on a wet US No. 2 corn lot; `+391,000c` on a bin-mixed lot) and real buyer reputation (`50 -> 52`), and NAV moves with it. The defect is not "no cash"; it is wrong/misleading prices, previews and observability around that cash.

## Documents

| File | Stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | 1. Orientation: are moisture, dockage and defect flags visible before a haul? |
| [02-inspection.md](02-inspection.md) | 2. Inspection: does `inspectionDefectReveal` fire and change the grade the elevator sees? |
| [03-bin-mixing.md](03-bin-mixing.md) | 3. Bin mixing: does mixing change grade/price or is it cosmetic? |
| [04-grade-discount.md](04-grade-discount.md) | 4. Grade discount: does `gradeDiscountFromPriceCents` agree with the live ticket? |
| [05-ticket-build.md](05-ticket-build.md) | 5. Ticket build: is `buildSettlementTicket` fed the real lot? |
| [06-settlement-cents.md](06-settlement-cents.md) | 6. Settlement cents: does `elevatorSettlementCents` match posted cash? |
| [07-tool-wiring.md](07-tool-wiring.md) | 7. Tool wiring: is `settle_elevator` exposed and dispatcher-settled? |
| [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | 8. Settlement and evidence: does a fixed-seed year land value, or is it cosmetic? |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regression scenarios |
| [probe-elevator.ts](probe-elevator.ts) | The fixed-seed dispatcher probe used for runtime evidence |

## Evidence classes

- **source-verified** - file/symbol pair, with the live-caller chain stated.
- **runtime-probed** - fixed-seed (`seed 1`) dispatcher probe via `createRun` + `createSession` + `invokeTool`; command and observed output recorded in the stage doc.
- **committed-artifact** - `docs/reference/scripted-year-baseline.json` (and its staleness finding).

## Probe setup and limits

The probe is `bun /tmp/opencode/elevator-probe.ts <mode>` (copied here as `probe-elevator.ts`), run from the repo root with seed `1`. Modes: `baseline`, `standing`, `caller-price`, `inspection`, `bin-mixing`, `partial`, `dest`, `reject`, `booking`, `matrix`, `matrix-args`, `orientation`, `grade-line`, `grade-no-cash`, `day-loop`, `clock`.

A full 365-day dispatcher loop was **not** re-run: the measured cost is ~7-8 s per phase (`clock` mode: 4 phases = 32,695 ms; `day-loop` mode: one full day = 28,917 ms), i.e. roughly three hours for 1,460 phases, and the operator forbids compute-heavy probes. The audit therefore uses (a) single-call dispatcher probes, (b) one full day + Night pass after settlement to prove persistence, and (c) committed-artifact/code evidence for the year horizon.

## Top-line findings

1. **F-01 High** - the entire `sales` observation slice is dropped by a 900-character budget (6,674 chars unbudgeted on the opening state), so the saleable-lot payable quote, dockage/inspection flags, elevator slots and buyer terms never reach the agent (the separate `storage` slice still shows stored-lot moisture and risk).
2. **F-02 High** - `spot_elevator` and `elevator` receiving are permanently `SLOT_FULL` (NPCs book 5,000/5,000 every day), and the reported `nextAvailableDay` is a false promise.
3. **F-03 High** - buyer standing is applied twice at elevator settlement (`reputationPriceMultiplier` then `reputationTermsMultiplier`); score 70 pays `1.0609x` against a documented "standing paid once".
4. **F-04 Medium** - a partial `settle_elevator` consumes the only same-day ticket id, so the remainder cannot be settled until the next day (`ALREADY_SETTLED`).
5. **F-05 Medium** - the `get_elevator_matrix` preview quotes `463,000c` where settlement pays `445,790c` for the same lot/destination.
6. **F-07 Medium** - the ticket `grade_discount` line is a residual plug; on a book-value-bound lot it prints `430,000c` while the same payload's canonical grade haircut is `9,200c`.
