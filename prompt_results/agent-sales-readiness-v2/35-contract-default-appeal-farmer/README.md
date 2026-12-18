# Contract default and appeal farmer - agent sales-readiness audit (v2 re-run)

Lens: **defaults take a fifty percent haircut and blacklist the buyer; appeal must clear markers.**
Persona: an AI agent playing one full 365-day season through the public tool surface
(`--seed 1`), signing a forward, forcing a default at settlement, recording the haircut, delay and
blacklist, then appealing without and with marker evidence. No live model provider was invoked.

**Verdict: NOT-READY.**

The default -> haircut -> blacklist -> appeal loop is reachable, but only through a cross-wired
trigger: the `buyer_default:` marker is written by the *seller's* forward shortfall, and the
deferred-pay settlement later reads that marker as a *buyer* default (50% haircut, blacklist,
standing and reputation hits). There is no independent buyer-nonpayment event. The 30-day
collection delay is inert at the published recovery rate, the appeal restores only part of the
standing hit and none of the cash, and a score-band blacklist has no appeal path at all. The
sales observation that should expose markers and buyer terms is pruned away by its own 900-char
budget in a normal run.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Reads exist, but the sales slice carrying markers/buyer terms is pruned to nothing. |
| 2 | Collection | [02-collection.md](02-collection.md) | `settleDueCollections` posts real cash, but no collection is ever booked at the published recovery rate. |
| 3 | Haircut and delay | [03-haircut-and-delay.md](03-haircut-and-delay.md) | 50% haircut is posted; the 30-day delay changes no cash timing. |
| 4 | Blacklist | [04-blacklist.md](04-blacklist.md) | Blacklist is real, but it is written by a path mislabelled as buyer default. |
| 5 | Reputation | [05-reputation.md](05-reputation.md) | Reputation moves, but default writes land on a key the standing read never sees for the elevator. |
| 6 | Appeal gate | [06-appeal-gate.md](06-appeal-gate.md) | Evidence gate is real and global; the appeal always grants and cannot clear band blacklists. |
| 7 | Probe | [07-probe.md](07-probe.md) | Fixed-seed with/without-appeal probe: reputation partly restored, cash never. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | The value lands in cash/NAV/standing when reached, but the intended event is not reachable in-year for late contracts. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list.

## Evidence labels

- **source-verified** - read in this checkout: file path + symbol + its live-caller chain.
- **runtime-probed** - executed here on fixed seed `1` with small Bun scripts in
  `/tmp/opencode/` against the public engine/dispatcher entry points (no test suite was run).
- **committed-artifact** - a committed doc/artifact, quoted as the intended design.

## Method

1. Read every non-test `lat.md` doc and the root `README.md` (the only docs the prompt allows).
2. Traced each named helper from its definition to live callers, starting at
   `src/farmbench/engine/market-system.ts#createMarketSystem` -> `settleDueForwardContracts`
   -> `settleDueCollections` and `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`
   -> `appeal_contract_default`.
3. Ran four fixed-seed probes (seed `1`) covering the haircut cascade, the appeal, the
   collection settler, the band blacklist, caller-price rejection and sales-slice pruning.
   No test file was executed. The probe scripts are checked into `probes/` (they were run from
   `/tmp/opencode/` during the audit).
