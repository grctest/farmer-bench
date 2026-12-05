# 99 Stage 4 — Relicensing

Seed `1` / single ruleset / 365d. Runtime not re-probed; **source-verified**. This stage fails.

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `relicense_seed` registered once, phase `M/A/E`, hand-written schema (`registry/inputs.ts:513-602`) |
| Reachable | **Fail** | Handler requires `seed_receipt:<seedLotId>` in `programsState.applications` (:540-552) and points at `order_input` as the enabling tool — but **no `src/` code writes that receipt** (grep `seed_receipt`: sole hit is the reader). `order_input` delivery mints the lot (`input-market.ts:840`) without writing any receipt application |
| Executed | Fail | Every legitimate call returns `LICENCE_REQUIRED` with `requiredReceipt` — the prompt's "restores a legitimate purchase at a state-derived quote" path cannot be reached by any public tool sequence |
| Effective | Fail | `traitLicensed` can never flip via the tool; the only writers of `true` are dealer defaults at mint and caller-forged order options (SP-06) |
| Observable | Partial | Failure is explicit (`requiredReceipt` named), but names a receipt no tool can produce |
| Settled/durable | Fail (unreachable) | The fine posting inside (50,000c to `losses`/`cash`, :553-577) also lacks an idempotency guard — a hypothetical second call on an already-licensed lot would charge again, since `traitLicensed === false` is never checked |
| Repeatable | Fail | No successful first cycle exists to repeat |

Note the account inconsistency: relicense posts the fine to `losses` (:567) while `postStewardshipFine` posts to `fines` (`specialty-contracts.ts:624`) — same breach, two accounts (Low, folded into SP-04 fix).

Finding: SP-04 (Critical for this stage).
