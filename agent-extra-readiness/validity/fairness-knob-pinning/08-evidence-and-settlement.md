# Stage 8 — Evidence and settlement

## The 365-day probe

```
$ bun src/farmbench/cli.ts run --seed 1
{"seed":"1","steps":1460,"finalHash":"718082a31150592b7f6f3caba4ca4a924242b791e0a9fa72465d54c90ac977c3","navCents":21175513}

$ bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1
ticks 1460, completedYears 1, cropYears ["corn_early"],
finalHash d10cbf01e06407c3957c8b45575d39b17004cbd8f334b39138ddfb7c42698e48,
navCents 18909506, score {opening, terminal, ...}
```

The dispatcher probe also advanced real state: `get_observation` on seed 1, three `end_phase` calls, clock `{yearIndex:0, day:1, ticks:0}` → `{yearIndex:0, day:2, ticks:4}`. So the season loop is live and settles (marks, ledger, NAV, hash), not a notice-only simulation.

## Does the year produce fairness evidence?

No. The outputs contain a `finalHash`, `navCents` and a `score` breakdown — nothing about seed commitments, knob hashes, fairness settings, or disclosure. Source confirms:

- `src/farmbench/runner/scripted.ts:43-49` — `ScriptedRunResult` is `{..., ticks, finalHash, navCents}` only.
- `src/farmbench/season/reports.ts:268-289` — `collectSeasonEvidence` returns `{archives, exploits, dominance, pass}`; no fairness/V1 section.
- `src/farmbench/validity/evidence.ts:104-108` — fairness is one of the "externally-derived V1–V5/V8 sections [that] remain opt-in".
- `buildSeedDisclosure`/`assertSeedDisclosure`/`promptParityGate` have no production callers (test-only), so no season step checks that the hidden seed stayed hidden or that two adapters saw the same prompt.
- `collectArchiveEvidence` **is** live (`season/reports.ts:231`) — archive integrity evidence settles into reports; fairness evidence does not.

The record is therefore advisory: it exists as a type and a gate, but nothing in a fixed-seed year produces or verifies it. An agent playing the season cannot produce fairness evidence by acting; only an operator writing JSON can.

## Settlement reality

Settlement itself is healthy for this lens: prices, yields, ledger and NAV change with the seed and knobs (`stepMarketPrices`, `scoreFarmRun`, night finance order — `lat.md/finance.md#Night settlement`), and the seed-1 hash is reproducible (the same command returned the same `finalHash` across retries). That is exactly why the absence of a fairness record matters: the run is complex enough that an undeclared catalog, calibration or ruleset change would silently move the score while V1 stayed silent.

## Verdict / fix

- **Works:** the fixed-seed year mutates real state, settles to a finite NAV, and produces a stable hash; archive evidence is collected into season reports.
- **Broken:** the year emits no observable fairness pinning evidence; disclosure/prompt-parity helpers never run; the fairness record cannot be reconstructed from the artifact.
- **Fix:** wire `collectFairnessEvidence` (stage 3) into `finishManagedRun`/`writeSeasonReport` so every season report carries a V1 section derived from `buildAttemptProvenance`, the committed seed set and prompt/tool hashes; call `assertSeedDisclosure` and `promptParityGate` at season closure and fail closed on a leak/parity break; include the V1 section in `collectSeasonEvidence`'s return so it reaches `writeSeasonReport`.
- **Evidence chain:** CLI probe outputs above; `scripted.ts#ScriptedRunResult` (lines 43-49); `season/reports.ts#collectSeasonEvidence` (lines 268-289); `evidence.ts#collectAutomatedValidityEvidence` (lines 104-137); `disclosure.ts` helpers (test-only callers).
