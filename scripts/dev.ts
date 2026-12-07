const targets = ['src/_elysia/app', 'src/_astro'];
const children = targets.map((cwd) =>
  Bun.spawn([process.execPath, 'run', '--cwd', cwd, 'dev'], {
    stdout: 'inherit',
    stderr: 'inherit',
    stdin: 'inherit',
  }),
);

let stopping = false;
const stop = (): void => {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    try {
      child.kill('SIGTERM');
    } catch {
      // already exited
    }
  }
};

process.on('SIGINT', stop);
process.on('SIGTERM', stop);

const codes = await Promise.all(children.map((child) => child.exited));
process.exit(codes.some((code) => code !== 0) ? 1 : 0);

export {};
