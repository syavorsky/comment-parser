const { join } = require('path');
const ts = require('typescript');

const typesDir = join(__dirname, '..', 'types');

// fixtures import the package by its own name, so types resolve through
// "exports" in package.json, the same way they do for the consumers
test.each([
  ['CommonJS', 'usage.cts'],
  ['ESM', 'usage.mts'],
])('types resolve from %s', (_, file) => {
  const program = ts.createProgram([join(typesDir, file)], {
    module: ts.ModuleKind.Node16,
    moduleResolution: ts.ModuleResolutionKind.Node16,
    target: ts.ScriptTarget.ES2019,
    strict: true,
    noEmit: true,
    types: [],
  });

  const messages = ts
    .getPreEmitDiagnostics(program)
    .map(({ messageText }) =>
      ts.flattenDiagnosticMessageText(messageText, '\n')
    );

  expect(messages).toEqual([]);
});
