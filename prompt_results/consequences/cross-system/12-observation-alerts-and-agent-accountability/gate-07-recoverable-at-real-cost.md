# Gate 7 - Recoverable at real cost

**Verdict: PASS**

- Evidence class: source-verified.
- The advertised enabling action is callable with its schema: `src/farmbench/tools/registry.ts#findTool` resolves each advertised name; `src/farmbench/runner/tool-validation.ts#validateToolArgs` enforces the schema; `src/farmbench/runner/dispatcher.ts#invokeTool` dispatches.
- Recovery is bounded and charged once through the domain paths (treatment, drying, repair, cleanup, disposal) with their once-keys (`src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry`).
- A paid `get_*` read such as `get_advice` is not treated as read-only in reflection (`src/farmbench/tools/registry-types.ts#isReadOnlyTool`, committed-artifact), so the tool slice does not promise a free action.
- Exception carried from audit 11: `clear_honey_residue` is callable but its cost/evidence gate is caller-supplied (F-11-01); it does not make the *hint* dead, only the clearance dishonest.
