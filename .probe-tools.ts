import { TOOL_REGISTRY, PLACEHOLDER_TOOL_NAMES, exportToolSchemas } from './src/farmbench/tools/registry.ts';
const rows = TOOL_REGISTRY.map(t => ({name:t.name, domain:t.domain, phase:t.phase, order:t.order, placeholder: t.placeholder===true, readOnly: t.readOnly===true, available: t.available!==undefined, prereq: t.prerequisite}));
console.log('count', rows.length);
console.log(JSON.stringify(rows));
console.log('placeholders', [...PLACEHOLDER_TOOL_NAMES].join(','));
console.log('schemas', exportToolSchemas().length);
