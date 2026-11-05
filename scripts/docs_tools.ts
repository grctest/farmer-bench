import { mkdir } from 'node:fs/promises';
import {
  exportToolSchemas,
  listTools,
} from '../src/farmbench/tools/registry.ts';

const tools = listTools();
const schemas = exportToolSchemas();
if (tools.length !== schemas.length) {
  throw new Error(
    `Tool registry/schema count mismatch: ${tools.length} tools, ${schemas.length} schemas`,
  );
}

const outputDirectory = 'docs/reference/tools';
await mkdir(outputDirectory, { recursive: true });

const schemasByDomain = new Map<string, (typeof schemas)[number][]>();
const schemaLocations: { readonly domain: string; readonly index: number }[] =
  [];
for (const [index, tool] of tools.entries()) {
  const schema = schemas[index];
  if (schema === undefined) {
    throw new Error(`Missing schema for registered tool at index ${index}`);
  }
  const domainSchemas = schemasByDomain.get(tool.domain) ?? [];
  schemaLocations.push({ domain: tool.domain, index: domainSchemas.length });
  domainSchemas.push(schema);
  schemasByDomain.set(tool.domain, domainSchemas);
}

const files: string[] = [];
const filesByDomain = new Map<string, string>();
for (const [domain, domainSchemas] of schemasByDomain) {
  const fileName = `${domain.replaceAll('_', '-')}.json`;
  const filePath = `tools/${fileName}`;
  if (files.includes(filePath)) {
    throw new Error(`Tool domain filename collision: ${fileName}`);
  }
  const output = JSON.stringify(domainSchemas, null, 2);
  await Bun.write(`${outputDirectory}/${fileName}`, `${output}\n`);
  files.push(filePath);
  filesByDomain.set(domain, filePath);
}

const manifest = {
  schemaVersion: 1,
  toolCount: schemas.length,
  files,
  order: schemaLocations.map(({ domain, index }) => {
    const file = filesByDomain.get(domain);
    if (file === undefined) {
      throw new Error(`Missing schema file for tool domain: ${domain}`);
    }
    return { file, index };
  }),
};
await Bun.write(
  'docs/reference/tools.json',
  `${JSON.stringify(manifest, null, 2)}\n`,
);
console.log(
  `Wrote ${schemas.length} tool schemas across ${files.length} domain files`,
);
