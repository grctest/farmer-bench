# Stage 8 — Performance, coaching and autonomy

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Standing/record visible | `src/farmbench/engine/community.ts:382-458`; `community.ts:289-353` | source-verified |
| Next enabling actions disclosed | `donate` description, rejection `enablingTool` fields | source-verified |
| Standing improves with safe donations | `src/farmbench/tools/registry/community.ts:1297-1305` | source-verified |
| Autonomy accept/refuse/cap | kind/phase/capacity gates (`community.ts:173-209,1251-1265`) | source-verified |

## Complete trace

- Agent sees standing, donation count, remaining intake and enabling tools; repeated safe gifts raise standing within a band.
- Autonomy is simulated through eligibility, phase window and capacity ceilings; failed unsafe donation does not improve standing.
- Coaching partially misleading: donated points are neutralized in NAV but not disclosed (NB-03); generic trade can still treat the food bank as a buyer (FB-01).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Standing/donation record/next action visible — yes. Autonomy simulated — yes. No silent recovery — yes.

## Findings raised here

- FB-01 (High), NB-03 (Low).
