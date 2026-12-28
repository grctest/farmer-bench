/** Journal wording for ignored arguments, carrying the value that was sent. */

export function ignoredArgNotes(
  ignoredArgs: readonly string[],
  args: Readonly<Record<string, unknown>>,
): string {
  return ignoredArgs
    .map((key) => {
      const value = args[key];
      return `${key}=${value === undefined ? 'not sent' : String(value)}`;
    })
    .join(', ');
}
