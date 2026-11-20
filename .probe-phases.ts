import { createRun } from './src/farmbench/engine/facade.ts';
import { availableToolsForState, toolsForPhase } from './src/farmbench/tools/registry.ts';
const run = await createRun({ seed: '1' });
for (const phase of ['morning','afternoon','evening','night']) {
  const names = availableToolsForState(run.state, phase).map(t=>t.name);
  console.log(phase, names.length);
}
const p = toolsForPhase('morning');
console.log('registry morning', p.length);
console.log(p.filter(t=>!['morning','*'].includes(t.phase)).slice(0,20).map(t=>`${t.name}:${t.phase}`));
