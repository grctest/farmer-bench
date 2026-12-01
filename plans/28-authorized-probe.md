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

Authorization is explicit and default off: the runner calls the pure
`assertProbeAuthorized` gate with `scope: 'fixed-seed-replay'` before recording
or comparing anything. It imports no providers, draws no RNG and performs no
IO; this proposal authorizes no probe to run.

Replay equality means the same seed plus the same ruleset reproduces the
same digest. The comparison points are the per-tick hashes and the terminal
digest, both built with the versioned canonical hash.

## 2. Hash construction

Build one canonical digest over seed, ruleset id, the ordered call log, the
ordered tick hashes, and the terminal hash, using the shared canonical hash
with its version domain tag plus a nested probe-format tag
(`PROBE_DIGEST_TAG`, from integer `PROBE_DIGEST_VERSION`), so a change to the
call/hash shape cannot collide with a digest from an older probe format. The
scaffolding lives in the pure engine module
for probe helpers; it takes no providers, draws no RNG, performs no IO, and
clamps log lengths to the documented ceilings. No money, inventory, or health
value is derived from the digest; it is identity evidence only.

## 3. Mixed-ruleset leaderboard rule (no-op guard)

With one supported ruleset there is only one ruleset id, so this rule is a
no-op guard: a board can no longer carry entries from more than one ruleset,
and the check always passes. It no longer rejects boards or qualifies scores;
replay equality reduces to the same seed reproducing the same digest.

## 4. Wiring recommendation (not done here)

- Keep the helpers pure and provider-free as shipped.
- Add an explicit opt-in probe flag on the runner; default off.
- Wire the caller-presence script into CI only after the advisory allowlist
  is reviewed: run scripts/caller-presence.ts as its own check step, ahead
  of the full suite, and keep it out of the default package.json check chain
  until then.
- No catalog ids, no new buyer lanes, and no new cash postings are part of
  this probe.
- The static consequence pins (`scripts/consequence-pins.ts`) and the notice
  stable-id assertion (`invariants-notice-dedup.ts`) are likewise unwired:
  recommend running the pin script as its own CI step and having the validity
  suite call the assertion, rather than editing package.json or test files.
