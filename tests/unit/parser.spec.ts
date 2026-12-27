import getStringifier from '../../src/stringifier/index.js';
import getParser from '../../src/parser/index.js';
import { seedTokens } from '../../src/util.js';

test('block with tags', () => {
  const parsed = getParser()(`
  /**
   * Description may go\x20
   * over few lines followed by @tags
   * @param {string} name name parameter
   *
   * @param {any} value value of any type
   */`);
  expect(parsed).toEqual([
    {
      description: 'Description may go over few lines followed by @tags',
      tags: [
        {
          tag: 'param',
          name: 'name',
          type: 'string',
          optional: false,
          description: 'name parameter',
          problems: [],
          source: [
            {
              number: 4,
              source: '   * @param {string} name name parameter',
              tokens: seedTokens({
                start: '   ',
                delimiter: '*',
                postDelimiter: ' ',
                tag: '@param',
                postTag: ' ',
                name: 'name',
                postName: ' ',
                type: '{string}',
                postType: ' ',
                description: 'name parameter',
              }),
            },
            {
              number: 5,
              source: '   *',
              tokens: seedTokens({
                start: '   ',
                delimiter: '*',
              }),
            },
          ],
        },
        {
          tag: 'param',
          name: 'value',
          type: 'any',
          optional: false,
          description: 'value of any type',
          problems: [],
          source: [
            {
              number: 6,
              source: '   * @param {any} value value of any type',
              tokens: seedTokens({
                start: '   ',
                delimiter: '*',
                postDelimiter: ' ',
                tag: '@param',
                postTag: ' ',
                name: 'value',
                postName: ' ',
                type: '{any}',
                postType: ' ',
                description: 'value of any type',
              }),
            },
            {
              number: 7,
              source: '   */',
              tokens: seedTokens({
                start: '   ',
                end: '*/',
              }),
            },
          ],
        },
      ],
      source: [
        {
          number: 1,
          source: '  /**',
          tokens: seedTokens({
            start: '  ',
            delimiter: '/**',
          }),
        },
        {
          number: 2,
          source: '   * Description may go ',
          tokens: seedTokens({
            start: '   ',
            delimiter: '*',
            postDelimiter: ' ',
            description: 'Description may go ',
          }),
        },
        {
          number: 3,
          source: '   * over few lines followed by @tags',
          tokens: seedTokens({
            start: '   ',
            delimiter: '*',
            postDelimiter: ' ',
            description: 'over few lines followed by @tags',
          }),
        },
        {
          number: 4,
          source: '   * @param {string} name name parameter',
          tokens: seedTokens({
            start: '   ',
            delimiter: '*',
            postDelimiter: ' ',
            tag: '@param',
            postTag: ' ',
            name: 'name',
            postName: ' ',
            type: '{string}',
            postType: ' ',
            description: 'name parameter',
            end: '',
          }),
        },
        {
          number: 5,
          source: '   *',
          tokens: seedTokens({
            start: '   ',
            delimiter: '*',
          }),
        },
        {
          number: 6,
          source: '   * @param {any} value value of any type',
          tokens: seedTokens({
            start: '   ',
            delimiter: '*',
            postDelimiter: ' ',
            tag: '@param',
            postTag: ' ',
            name: 'value',
            postName: ' ',
            type: '{any}',
            postType: ' ',
            description: 'value of any type',
          }),
        },
        {
          number: 7,
          source: '   */',
          tokens: seedTokens({
            start: '   ',
            end: '*/',
          }),
        },
      ],
      problems: [],
    },
  ]);
});

test('tag with name and description on second line', () => {
  const parsed = getParser()(`
  /**
   * @param {string}
   *   foo The foo.
   */`);
  expect(parsed).toEqual([
    {
      description: '',
      tags: [
        {
          tag: 'param',
          name: 'foo',
          type: 'string',
          optional: false,
          description: 'The foo.',
          problems: [],
          source: [
            {
              number: 2,
              source: '   * @param {string}',
              tokens: seedTokens({
                start: '   ',
                delimiter: '*',
                postDelimiter: ' ',
                tag: '@param',
                postTag: ' ',
                type: '{string}',
              }),
            },
            {
              number: 3,
              source: '   *   foo The foo.',
              tokens: seedTokens({
                start: '   ',
                delimiter: '*',
                postDelimiter: '   ',
                name: 'foo',
                postName: ' ',
                description: 'The foo.',
              }),
            },
            {
              number: 4,
              source: '   */',
              tokens: seedTokens({
                start: '   ',
                end: '*/',
              }),
            },
          ],
        },
      ],
      source: [
        {
          number: 1,
          source: '  /**',
          tokens: seedTokens({
            delimiter: '/**',
            start: '  ',
          }),
        },
        {
          number: 2,
          source: '   * @param {string}',
          tokens: seedTokens({
            start: '   ',
            delimiter: '*',
            postDelimiter: ' ',
            tag: '@param',
            postTag: ' ',
            type: '{string}',
          }),
        },
        {
          number: 3,
          source: '   *   foo The foo.',
          tokens: seedTokens({
            start: '   ',
            delimiter: '*',
            postDelimiter: '   ',
            name: 'foo',
            postName: ' ',
            description: 'The foo.',
          }),
        },
        {
          number: 4,
          source: '   */',
          tokens: seedTokens({
            start: '   ',
            end: '*/',
          }),
        },
      ],
      problems: [],
    },
  ]);
});

test('`spacing` function applies to descriptions only', () => {
  const [block] = getParser({
    spacing: (lines) =>
      lines
        .map(({ tokens }) => tokens.description.trim())
        .filter((description) => description !== '')
        .join('|'),
  })(
    '/**\n * one\n * two\n * @a {function(\n *   b\n * )} c three\n *   four\n */'
  );

  expect(block.description).toBe('one|two');
  expect(block.tags[0].type).toBe('function(b)');
  expect(block.tags[0].name).toBe('c');
  expect(block.tags[0].description).toBe('three|four');
  expect(block.problems).toEqual([]);
});

describe('`spacing: dedent`', () => {
  const parse = (...lines: string[]) =>
    getParser({ spacing: 'dedent' })(lines.join('\n'))[0];

  test('fenced code in a tag description', () => {
    const { tags } = parse(
      '/**',
      ' * @fires {CustomEvent<{ a: B }>} copied',
      ' *        Fires when copied.',
      ' *',
      ' *        ```js',
      ' *        detail: {',
      ' *          url: string',
      ' *        }',
      ' *        ```',
      ' *',
      ' */'
    );
    expect(tags[0].description).toBe(
      [
        'Fires when copied.',
        '',
        '```js',
        'detail: {',
        '  url: string',
        '}',
        '```',
      ].join('\n')
    );
  });

  test('text next to the tag does not count as indentation', () => {
    const { tags } = parse(
      '/**',
      ' * @a {b} c   one',
      ' *     two',
      ' *       three',
      ' * @d {e}',
      ' *   f one',
      ' *     two',
      ' */'
    );
    expect(tags.map(({ description }) => description)).toEqual([
      'one\ntwo\n  three',
      'one\ntwo',
    ]);
  });

  test('block description', () => {
    expect(
      parse('/**', ' *', ' *    one', ' *      two', ' *', ' *    three', ' */')
        .description
    ).toBe('one\n  two\n\nthree');
    expect(parse('/**   one', ' *   two', ' *     three */').description).toBe(
      'one\ntwo\n  three'
    );
  });

  test('no delimiters', () => {
    expect(parse('/**', '    one', '      two', '*/').description).toBe(
      'one\n  two'
    );
  });

  test('multi-line type', () => {
    const { tags } = parse(
      '/**',
      ' * @a {function(',
      ' *   number',
      ' * )} b one',
      ' *   two',
      ' */'
    );
    expect(tags[0].type).toBe('function(\n  number\n)');
    expect(tags[0].description).toBe('one\ntwo');
  });

  test('nothing to describe', () => {
    const block = parse('/**', ' *', ' * @a', ' */');
    expect(block.description).toBe('');
    expect(block.tags[0].description).toBe('');
  });
});

test('tag with type, name and description on subsequent lines', () => {
  const parsed = getParser()(`
  /**
   * @param
   * {string}
   *   foo
   * The foo.
   */`);
  expect(parsed).toEqual([
    {
      description: '',
      tags: [
        {
          tag: 'param',
          name: 'foo',
          type: 'string',
          optional: false,
          description: 'The foo.',
          problems: [],
          source: [
            {
              number: 2,
              source: '   * @param',
              tokens: seedTokens({
                start: '   ',
                delimiter: '*',
                postDelimiter: ' ',
                tag: '@param',
              }),
            },
            {
              number: 3,
              source: '   * {string}',
              tokens: seedTokens({
                start: '   ',
                delimiter: '*',
                postDelimiter: ' ',
                type: '{string}',
              }),
            },
            {
              number: 4,
              source: '   *   foo',
              tokens: seedTokens({
                start: '   ',
                delimiter: '*',
                postDelimiter: '   ',
                name: 'foo',
              }),
            },
            {
              number: 5,
              source: '   * The foo.',
              tokens: seedTokens({
                start: '   ',
                delimiter: '*',
                postDelimiter: ' ',
                description: 'The foo.',
              }),
            },
            {
              number: 6,
              source: '   */',
              tokens: seedTokens({
                start: '   ',
                end: '*/',
              }),
            },
          ],
        },
      ],
      source: [
        {
          number: 1,
          source: '  /**',
          tokens: seedTokens({
            delimiter: '/**',
            start: '  ',
          }),
        },
        {
          number: 2,
          source: '   * @param',
          tokens: seedTokens({
            start: '   ',
            delimiter: '*',
            postDelimiter: ' ',
            tag: '@param',
          }),
        },
        {
          number: 3,
          source: '   * {string}',
          tokens: seedTokens({
            start: '   ',
            delimiter: '*',
            postDelimiter: ' ',
            type: '{string}',
          }),
        },
        {
          number: 4,
          source: '   *   foo',
          tokens: seedTokens({
            start: '   ',
            delimiter: '*',
            postDelimiter: '   ',
            name: 'foo',
          }),
        },
        {
          number: 5,
          source: '   * The foo.',
          tokens: seedTokens({
            start: '   ',
            delimiter: '*',
            postDelimiter: ' ',
            description: 'The foo.',
          }),
        },
        {
          number: 6,
          source: '   */',
          tokens: seedTokens({
            start: '   ',
            end: '*/',
          }),
        },
      ],
      problems: [],
    },
  ]);
});

test('`spacing: preserve` with custom markers', () => {
  const markers = { start: '##', nostart: '###', delim: '#', end: '##' };
  const [block] = getParser({ spacing: 'preserve', markers })(
    '##\n # desc\n # @a {b} c d\n #   e\n##'
  );

  expect(block.description).toBe('desc');
  expect(block.tags[0].description).toBe('d\n  e');
});

test('no source cloning', () => {
  const parsed = getParser()(`
  /**
   * Description may go\x20
   * over few lines followed by @tags
   * @param {string} name name parameter
   *
   * @param {any} value value of any type
   */`);
  expect(parsed[0].tags[0].source[0] === parsed[0].source[3]).toBe(true);
});

test('empty multi-line block', () => {
  const parsed = getParser()(`
  /**
   *
   */`);
  expect(parsed).toEqual([
    {
      description: '',
      tags: [],
      source: [
        {
          number: 1,
          source: '  /**',
          tokens: {
            delimiter: '/**',
            description: '',
            end: '',
            lineEnd: '',
            name: '',
            postDelimiter: '',
            postName: '',
            postTag: '',
            postType: '',
            start: '  ',
            tag: '',
            type: '',
          },
        },
        {
          number: 2,
          source: '   *',
          tokens: {
            delimiter: '*',
            description: '',
            end: '',
            lineEnd: '',
            name: '',
            postDelimiter: '',
            postName: '',
            postTag: '',
            postType: '',
            start: '   ',
            tag: '',
            type: '',
          },
        },
        {
          number: 3,
          source: '   */',
          tokens: {
            delimiter: '',
            description: '',
            end: '*/',
            lineEnd: '',
            name: '',
            postDelimiter: '',
            postName: '',
            postTag: '',
            postType: '',
            start: '   ',
            tag: '',
            type: '',
          },
        },
      ],
      problems: [],
    },
  ]);
});

test('empty one-line block', () => {
  const parsed = getParser()(`
  /** */`);
  expect(parsed).toEqual([
    {
      description: '',
      tags: [],
      source: [
        {
          number: 1,
          source: '  /** */',
          tokens: {
            delimiter: '/**',
            description: '',
            end: '*/',
            lineEnd: '',
            name: '',
            postDelimiter: ' ',
            postName: '',
            postTag: '',
            postType: '',
            start: '  ',
            tag: '',
            type: '',
          },
        },
      ],
      problems: [],
    },
  ]);
});

test.each([
  ['one-star', '/*\n*\n*/'],
  ['three-star', '/***\n*\n*/'],
  ['one-star oneliner', '/* */'],
  ['three-star oneliner', '/*** */'],
])('skip block - %s', (name, source) => {
  expect(getParser()(source)).toEqual([]);
});

test.each([
  ['negative', -1],
  ['float', 1.5],
])('invalid start line - %s', (name, startLine) => {
  expect(() => getParser({ startLine })).toThrow('Invalid startLine');
});

describe('blocks sharing a line', () => {
  const stringify = getStringifier();
  const summary = (source: string, options = {}) =>
    getParser(options)(source).map((block) => [
      block.source.map(({ number }) => number),
      stringify(block),
      block.description,
      block.tags.map(({ tag, type, name }) => [tag, type, name]),
    ]);

  test('adjacent blocks', () => {
    expect(summary('/** a *//** @b {c} d */ /** e */')).toEqual([
      [[0], '/** a */', 'a', []],
      [[0], '/** @b {c} d */', '', [['b', 'c', 'd']]],
      [[0], ' /** e */', 'e', []],
    ]);
  });

  test('multi-line block opens and closes next to the others', () => {
    expect(
      summary('/** a *//**\n * b\n * @c {d} e\n *//** f */\n/** g */')
    ).toEqual([
      [[0], '/** a */', 'a', []],
      [[0, 1, 2, 3], '/**\n * b\n * @c {d} e\n */', 'b', [['c', 'd', 'e']]],
      [[3], '/** f */', 'f', []],
      [[4], '/** g */', 'g', []],
    ]);
  });

  test('code after the block', () => {
    expect(
      summary('/** @type {x} */ const a = 1;\nfoo();\n/** b */', {
        startLine: 5,
      })
    ).toEqual([
      [[5], '/** @type {x} */', '', [['type', 'x', '']]],
      [[7], '/** b */', 'b', []],
    ]);
  });

  test('blocks and comments following something else are ignored', () => {
    expect(
      summary('/** a */ b /** c */\n/** d *//* e */\nf(/** g */ h)\n/** i */')
    ).toEqual([
      [[0], '/** a */', 'a', []],
      [[1], '/** d */', 'd', []],
      [[3], '/** i */', 'i', []],
    ]);
  });

  test('line source matches the tokens', () => {
    const blocks = getParser()('/** a */ /** b */  \r\n/** c */ d\r\n');
    expect(blocks.map(({ source }) => source[0].source)).toEqual([
      '/** a */',
      ' /** b */  \r',
      '/** c */',
    ]);
    blocks.forEach((block) =>
      expect(stringify(block)).toBe(block.source[0].source)
    );
  });

  test('same start and end markers close at the end of line only', () => {
    const markers = { start: '##', nostart: '###', delim: '#', end: '##' };
    expect(summary('##\n # a ## b\n##', { markers })).toEqual([
      [[0, 1, 2], '##\n # a ## b\n##', 'a ## b', []],
    ]);
  });
});
