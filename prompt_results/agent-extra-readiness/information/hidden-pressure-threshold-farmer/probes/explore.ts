/** Exploratory fixed-seed --seed 1 probe of the wildlife tool surface. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { TOOL_REGISTRY } from '../../../../src/farmbench/tools/registry.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const names = TOOL_REGISTRY.map((t) => t.name);
const wildlifeTools = names.filter((n) => /wildlife|scout|spray_field/.test(n));
const fields = run.state.fields.map((f) => ({
  id: f.id,
  acres: f.acres,
  cropId: f.cropStand?.cropId ?? null,
  wildlifeSeam: f.wildlife !== undefined,
}));

console.log(JSON.stringify({ seed: '1', toolCount: names.length, wildlifeTools, fields }, null, 2));

const scout = await invokeTool(session, 'scout_wildlife', { fieldId: fields[0]?.id });
console.log('SCOUT_WILDLIFE:', JSON.stringify(scout, null, 2));

const status = await invokeTool(session, 'get_wildlife_status', { fieldId: fields[0]?.id });
console.log('GET_WILDLIFE_STATUS:', JSON.stringify(status, null, 2));

const install = await invokeTool(session, 'install_wildlife_control', {
  fieldId: fields[0]?.id,
  controlId: 'deer_fence',
});
console.log('INSTALL_WILDLIFE_CONTROL:', JSON.stringify(install, null, 2));

const status2 = await invokeTool(session, 'get_wildlife_status', { fieldId: fields[0]?.id });
console.log('GET_WILDLIFE_STATUS_AFTER:', JSON.stringify(status2, null, 2));
