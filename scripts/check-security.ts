const patterns = [/sk-or-[A-Za-z0-9]/, /sk-ant-[A-Za-z0-9]/, /ghp_[A-Za-z0-9]/];
let failed = false;
for await (const path of new Bun.Glob('src/**/*.ts').scan({ cwd: '.' })) {
  const text = await Bun.file(path).text();
  for (const pattern of patterns) {
    if (pattern.test(text)) {
      console.error(`Potential secret in ${path}`);
      failed = true;
    }
  }
}
if (failed) {
  process.exit(1);
}
console.log('Security check passed.');

export {};
