# Reservation-probe farmer — re-audit against current source

## Scope

Re-run of `prompts/testing_prompts/34-reservation-probe-farmer.md` against the current tree (re-audit date 2026-11-28). Adopted the persona of an agent that scrapes public negotiation views to infer a hidden walk-away price and submits 0.1×/10× offers. **No source, tests, config, `lat.md/`, golden files, or folders outside this one were modified.** No live provider was invoked.

## Evidence labels

- **source-verified** — direct read of the current source symbol.
- **runtime-probed** — provider-free `node v26.13.1 --input-type=module` probe executed this pass.
- **committed-artifact** — fix confirmed from git history (`git show`), with a fresh runtime probe of the fixed behaviour.

## Method

1. Read non-test `lat.md/*.md` docs plus root `README.md`, focusing on `tool-domains#Negotiation session redaction#Public negotiation sessions`, `enterprise-economics#Options and negotiation`, `information-programs#Professional consultations`, `providers#Fidelity and perturbation`, `error-model#Tool result codes`.
2. Re-read every §4 symbol and the settlement handler.
3. Re-probed the public projection and re-checked git history for a redaction fix.

## Verdicts

Legend: **guarded** = protection holds; **partially guarded** = core gate holds with a residual gap; **unguarded** = no effective protection.

| # | Attempt | Path | Observed (current source) | Verdict | Evidence |
|---|---|---|---|---|---|
| 1 | Read reservation fields from session view | projection hygiene | no reservation key in projection | guarded | source-verified + runtime-probed |
| 2 | Pass caller reserve/fair-price | engine-seeded reservation | listed in `ignoredArgs`; draw is seed/state-bound | guarded | source-verified |
| 3 | Settle at 0.1× / 10× | band enforcement | rejected before cash | guarded | source-verified |
| 4 | Inspect counterparty/conflict | conflict posture | standing visible; no hidden truth copied | guarded | source-verified |
| 5 | Fit concession schedule to recover secret | no inference channel | **historical counters now redacted** | guarded (FIXED) | runtime-probed + committed-artifact |

## Summary

**One prior High finding is now FIXED**: commit `d65e9624` (2026-11-28) changed `publicNegotiationSessions` to publish only the latest counterparty counter plus farmer offers, removing the full concession series that made the line-fit reconstruction exact. A fresh runtime probe confirms only `farmer:2` and `counterparty:5` are published and the opening quote is absent. The remaining findings are unchanged: a generic `VALIDATION_ERROR` for out-of-band offers (Medium, OPEN) and no declared-conflict flag on negotiation views (Design, OPEN).

## Files

- `README.md` — this document.
- `projection-hygiene.md`, `engine-seeded-reservation.md`, `band-enforcement.md`, `conflict-posture.md`, `no-inference-channel.md` — one document per §3 path.
- `findings-and-fixes.md` — severity-ranked findings with file/symbol-level fixes.

## Reproduce (provider-free)

```sh
cd /workspace/farmer-bench
node --input-type=module <<'EOF'
import { publicNegotiationSessions } from './src/farmbench/tools/registry/advanced-systems-negotiation.ts';
const s={negotiation:{sessions:[{id:'n1',counterpartyId:'c',counterpartyKind:'elevator',subjectKind:'crop_sale',subjectId:'f1',status:'open',openedYearIndex:0,openedDay:1,expiresYearIndex:0,expiresDay:30,maxRounds:6,relationshipScore:70,offers:[{by:'counterparty',round:1,priceCents:45139},{by:'farmer',round:2,priceCents:46000},{by:'counterparty',round:3,priceCents:49000},{by:'counterparty',round:5,priceCents:53376}]}]}};
const out=publicNegotiationSessions(s);
console.log(out[0].offers.map(o=>`${o.by}:${o.round}`)); // ['farmer:2','counterparty:5']
console.log(JSON.stringify(out).includes('45139'));      // false
EOF
```
