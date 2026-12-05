# 73 Stage 7 — Profit and repeatability

Verdict: **Not verifiable** for economics; **Partially functional** for technical repeatability (source-traced). No fixed-seed 365-day persona run was authorized or performed, so no terminal-state or profitability claim is made.

| Question | Evidence | Class | File:symbol |
|---|---|---|---|
| Can a second sale cycle run? | All outlets remove head proportionally and splice at zero, so a remaining/new herd can be sold again through the same handlers; scheduled pickup is removed once at Night | source-verified | `removeHeadAndValue` callers (stage 2/3/6) |
| Wrong-routing cost | PA-01 first-herd selection can sell the wrong pen (different weight/condition/grade ⇒ different payout basis, stage 2 formulas); PA-04 handler choice alone changes receivable for same head | source-verified | `markets.ts:1230-1232,1401-1439`; depth `691-700` |
| Blocked sale / missed pickup | Gate/slot rejections are non-destructive and retryable next day/phase (stage 4); processor head is removed at send, so a blocked-after-send pickup does not restore head — cash arrives at Night due date regardless of agent action that day | source-verified | `market-system.ts:996-1045` |
| 365-day terminal run | Not probed. Generic reference driver seeds 1–3 unprofitable (`README.md:3`) — committed-artifact, different (crop/layer scripted) strategy | committed-artifact | `README.md`; `docs/reference/scripted-year-baseline.json` (not re-run) |
| Persona profitability | No seed/ruleset/opening run exists for this persona in this audit; prices are provisional constants (auction spread 0.16, processor dressing shares, sheep flat 20000) | source-verified absence | stage 2/3 formulas |

Repeatability caveats that would affect a long run: movement-row cap/invariant defect (prompt 74 MV-01, Critical) triggers after 257 movement rows on a herd; future-pickup slot bookings consume today's capacity (PA-03), so a disciplined multi-day pickup calendar derived from `get_processor_queue` can fail with `NO_DELIVERY_SLOT`/`DELIVERY_REJECTED` at commit time. Guard paths (integer head, insufficient head, gate codes) fail before mutation on traced paths.
