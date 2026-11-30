# 28 — Authorized Probe Design (Proposal)

Status: proposal. This plan authorizes nothing to run; it records the probe
design for the cross-system run-identity finding so a future wave can wire it
behind an explicit flag. Canonical spec 24 remains authoritative; this plan
changes no rules, prices, or scenarios.

## 1. What the probe records

Record the exact dispatcher calls and hashes for a fixed-seed slice:

- Session creation: seed, ruleset id, scenario id, horizon.
- Each tool invocation: tool name, action, canonical args, phase and tick.
- Each tick commit: tick index and canonical state hash.
- Terminal: score basis and terminal hash.

Replay equality means the same seed plus the same ruleset reproduces the
same digest. The comparison points are the per-tick hashes and the terminal
digest, both built with the versioned canonical hash.

## 2. Hash construction

Build one canonical digest over seed, ruleset id, the ordered call log, the
ordered tick hashes, and the terminal hash, using the shared canonical hash
with its version domain tag. The scaffolding lives in the pure engine module
for probe helpers; it takes no providers, draws no RNG, performs no IO, and
clamps log lengths to the documented ceilings. No money, inventory, or health
value is derived from the digest; it is identity evidence only.

## 3. Mixed-ruleset leaderboard rule

A leaderboard is valid only under a single ruleset id. If entries carry more
than one distinct ruleset id, the board is rejected with the offending ids
named. Single-ruleset boards pass. This keeps standard and realism runs from
sharing a ranking without blocking either ruleset on its own board.

## 4. Wiring recommendation (not done here)

- Keep the helpers pure and provider-free as shipped.
- Add an explicit opt-in probe flag on the runner; default off.
- Wire the caller-presence script into CI only after the advisory allowlist
  is reviewed: run scripts/caller-presence.ts as its own check step, ahead
  of the full suite, and keep it out of the default package.json check chain
  until then.
- No catalog ids, no new buyer lanes, and no new cash postings are part of
  this probe.
