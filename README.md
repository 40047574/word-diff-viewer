# word-diff-viewer

A small word-level diff viewer for two short text files. It keeps a few unchanged words around each change and marks deletions as `[-old-]` and insertions as `{+new+}`.

```sh
node --experimental-strip-types src/cli.ts before.txt after.txt --context 2
```

Example output:

```text
the [-old-] {+new+} cron job runs every minute
```

Run the test suite with `npm test`. Requires Node 22.6 or newer.
