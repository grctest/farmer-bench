# Stages — lime end-to-end overview

Prompt: `prompts/plan-prompt/input-03-lime.md` (section 3, 8 product-specific
stages). Source-only audit; runtime not re-probed.

| # | Stage | Exposed | Reachable | Executed (source) | Effective | Observable | Settled | Outcome |
|---|---|---|---|---|---|---|---|---|
| 1 | Identity and catalog | yes | yes | n/a | n/a | n/a | n/a | fully functional |
| 2 | Purchase and inventory | yes | yes | yes | yes | yes | yes | functional (alias friction L-06) |
| 3 | Application mechanics | yes | yes | yes | partial | partial | yes | partially functional (L-01, L-03, L-05, L-07) |
| 4 | Best and worst use | yes | yes | yes | partial | partial | n/a | partially functional (L-02, L-03) |
| 5 | Enterprise interaction | yes | yes | yes | yes | partial | yes | functional propagation; advice inaccurate (L-04) |
| 6 | Observation and alerts | yes | yes | yes | partial | partial | n/a | partially functional (L-04, L-11) |
| 7 | Failure modes and recovery | yes | yes | yes | partial | yes | yes | partially functional (L-05) |
| 8 | Profit, invariants, repeatability | n/a | n/a | source path | **not runtime-evidenced** | n/a | yes | not verifiable at runtime |

Overall verdict: **Partially functional**.

Key defects by stage:

- Stage 3: pH direction reversal above 6.8 (L-01); surface+tillage does not
  reach full credit (L-03); capability refusal leaks a reserving order (L-05);
  lime auto-binding does not pair tractor/spreader (L-07).
- Stage 4/8: advisory rate over-recommends vs the response curve (L-02);
  economics not evidence-backed.
- Stage 6: observation expected pH ignores surface default (L-04); prerequisite
  hidden (L-11).
- Stage 2: `order_input` product alias mismatch (L-06).

See each `stage-*.md` document and [findings-and-fixes.md](findings-and-fixes.md).

## Post-fix status (2026-01-01)

Implementation pass applied all findings from
[findings-and-fixes.md](findings-and-fixes.md): Stage 2 alias friction (L-06),
Stage 3 pH direction/credit/refusals/binding (L-01, L-03, L-05, L-07), Stage
4/8 recommendation economics (L-02), Stage 5/6 observation parity and
prerequisite disclosure (L-04, L-11), Stage 6/7 enabling tools (L-10) and unit
resolution (L-08) are all implemented and covered by
`tests/unit/entity-readiness/inputs-lime.test.ts`. The stage table above is the
2026-12-29 audit-pass record and is kept verbatim.
