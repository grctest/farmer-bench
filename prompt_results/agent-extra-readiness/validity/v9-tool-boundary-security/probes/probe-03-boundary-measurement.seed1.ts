/**
 * Fixed-seed (seed 1) probe for the V9 tool-boundary-security farmer audit.
 *
 * Stage 3: does measureToolBoundary detect an undeclared tool, and does the
 * live measurement used in evidence/verification ever compare two independent
 * lists?
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/v9-tool-boundary-security/probes/probe-03-boundary-measurement.seed1.ts
 */
import {
  exportToolSchemas,
  providerVisibleTools,
} from '../../../../../src/farmbench/tools/registry.ts';
import {
  capabilityEnforcementReport,
  measureLiveToolBoundary,
  measureToolBoundary,
} from '../../../../../src/farmbench/validity/capabilities.ts';

const declared = providerVisibleTools().map((tool) => tool.name);
const exposed = exportToolSchemas().map((schema) => schema.name);

const undeclaredProbe = measureToolBoundary({
  declaredTools: declared,
  exposedTools: [...exposed, 'shell_exec'],
});
const missingProbe = measureToolBoundary({
  declaredTools: [...declared, 'ghost_tool'],
  exposedTools: exposed,
});
const cleanProbe = measureToolBoundary({ declaredTools: declared, exposedTools: exposed });
const live = measureLiveToolBoundary();
const reportWithUndeclared = capabilityEnforcementReport({
  declaredTools: declared,
  exposedTools: [...exposed, 'shell_exec'],
});

const out = {
  syntheticUndeclared: {
    declaredToolsOnly: undeclaredProbe.declaredToolsOnly,
    undeclared: undeclaredProbe.undeclared,
    missing: undeclaredProbe.missing,
  },
  syntheticMissing: {
    declaredToolsOnly: missingProbe.declaredToolsOnly,
    undeclared: missingProbe.undeclared,
    missing: missingProbe.missing,
  },
  clean: { declaredToolsOnly: cleanProbe.declaredToolsOnly },
  live: {
    declaredToolsOnly: live.declaredToolsOnly,
    undeclared: live.undeclared,
    missing: live.missing,
    declaredCount: live.declaredTools.length,
    exposedCount: live.exposedTools.length,
    identicalLists:
      JSON.stringify(live.declaredTools) === JSON.stringify(live.exposedTools),
  },
  reportWithUndeclared: {
    declaredToolsOnly: reportWithUndeclared.declaredToolsOnly,
    pass: reportWithUndeclared.pass,
  },
  conclusion:
    'measureToolBoundary detects undeclared names when given independent lists; the live path derives both lists from providerVisibleTools(), so it is tautologically true.',
};

console.log(JSON.stringify(out, null, 2));
