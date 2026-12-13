# 49 - The machinery-auction farmer

Narrow sales lens: **hammer from book, condition, hours, age and seeded noise; reserve failure and relist cost**. This audit traces whether a machine can be listed, estimated, reserved, settled to cash, and relisted after a reserve failure through the public tool surface.

## Verdict

**PASS WITH FINDINGS** - the auction is a real, deterministic, settled sale with a functioning reserve gate and a once-only relist fee. One Medium (pre-listing estimate does not share settlement's seed/basis) and two Low issues remain.

- Technical result: hammer = `fullConditionValueCents x condition x hours x age x market-day noise` from the `machinery.auction` stream; reserve gates the gross hammer; settlement nets 3% commission + 15,000c transport, posts cash and gain/loss, removes the machine; `relist_machine_auction` charges 7,500c once to `contractor_expense`.
- Economic result: **not established** - no dispatcher probe or fixed-seed year was authorized. Runtime not re-probed.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Hammer inputs | [stage-2-hammer-inputs.md](stage-2-hammer-inputs.md) |
| 3 Reserve gate | [stage-3-reserve-gate.md](stage-3-reserve-gate.md) |
| 4 Settlement | [stage-4-settlement.md](stage-4-settlement.md) |
| 5 Relist cost | [stage-5-relist-cost.md](stage-5-relist-cost.md) |
| 6 Auction tools | [stage-6-auction-tools.md](stage-6-auction-tools.md) |
| 7 Determinism | [stage-7-determinism.md](stage-7-determinism.md) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification | [verification.md](verification.md) |

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 2 |

## Design docs used

`lat.md/machinery-labor.md` (acquisition and auctions), `lat.md/scoring.md`, `lat.md/events-markets.md` (no machinery-auction section exists; the auction is documented under machinery-labor), `README.md`.
