# Migrating 0.x to 1.x

## Parser

0.x can be mostly translated into 1.x one way or another. The idea behind the new config structure is to handle only the most common cases, and provide the fallback for alternative implementation.

### `dotted_names: boolean`

> By default dotted names like `name.subname.subsubname` will be expanded into nested sections, this can be prevented by passing opts.dotted_names = false.

**Removed** This feature is removed but still can be done on top of the `parse()` output. Please post a request or contribute a PR if you need it.

### `trim: boolean`

> Set this to false to avoid the default of trimming whitespace at the start and end of each line.

In the new parser all original spacing is kept along with comment lines in `.source`. Description lines are joined together depending on `spacing` option

**New option:**

- `spacing: "compact"` lines concatenated with a single space and no line breaks
- `spacing: "preserve"` keeps line breaks and space around as is. Indentation space counts from `*` delimiter or from the start of the line if the delimiter is omitted

For a completely freeform strategy, pass a function `(lines: Line[]) => string` to the description tokenizer. All original spacing can be accessed, so there is no limit to how this can be implemented. See [primitives.ts](./src/primitives.ts) and [tokenizers/description.ts](./src/parser/tokenizers/description.ts)

```js
import { parse, tokenizers } from 'comment-parser'

const join = (lines) =>
  lines
    .map(({ tokens }) => tokens.description.trim())
    .filter((description) => description !== '')
    .join(' / ')

parse(source, {
  tokenizers: [
    tokenizers.tag(),
    tokenizers.type(),
    tokenizers.name(),
    tokenizers.description(join),
  ],
})
```

This applies to the tag descriptions. The block description follows the `spacing` option

### `join: string | number | boolean`

> If the following lines of a multiline comment do not start with a star, `join` will have the following effect on tag source (and description) when joining the lines together:
>
> - If a string, use that string in place of the leading whitespace (and avoid newlines).
> - If a non-zero number (e.g., 1), do no trimming and avoid newlines.
> - If undefined, false, or 0, use the default behavior of not trimming but adding a newline.
> - Otherwise (e.g., if join is true), replace any leading whitespace with a single space and avoid newlines.
>
> Note that if a multi-line comment has lines that start with a star, these will be appended with initial whitespace as is and with newlines regardless of the join setting.

See the `spacing` option above, all the variations can be fine-tuned with a custom function passed to the description tokenizer

### `fence: string | RegExp | ((source: string) => boolean)`

> Set to a string or regular expression to toggle state upon finding an odd number of matches within a line. Defaults to ```.
>
> If set to a function, it should return true to toggle fenced state; upon returning true the first time, this will prevent subsequent lines from being interpreted as starting a new jsdoc tag until such time as the function returns true again to indicate that the state has toggled back.

This is mostly kept the same, but regular expressions are not supported anymore

**New options:**

- ```` fence: '```' ```` same as 0.x
- `fence: (source: string) => boolean` same as 0.x, but the `Options` type allows only a string, so TypeScript needs a cast, see [parser/block-parser.ts](./src/parser/block-parser.ts)

### `parsers: Parser[]`

> In case you need to parse tags in different way you can pass opts.parsers = [parser1, ..., parserN], where each parser is function name(str:String, data:Object):{source:String, data:Object}.
> ...

**New options:**

- `tokenizers: Tokenizer[]` is a list of functions extracting the `tag`, `type`, `name` and `description` tokens from this string. See [parser/spec-parser.ts](./src/parser/spec-parser.ts) and [primitives.ts](./src/primitives.ts)

Default tokenizers chain is

```js
[
  tagTokenizer(),
  typeTokenizer(spacing),
  nameTokenizer(),
  descriptionTokenizer(spacing),
]
```

where

```ts
type Tokenizer = (spec: Spec) => Spec

interface Spec {
  tag: string;
  name: string;
  default?: string;
  type: string;
  optional: boolean;
  description: string;
  problems: Problem[];
  source: Line[];
}
```

chain starts with blank `Spec` and each tokenizer fulfills a piece using `.source` input

## Stringifier

> One may also convert comment-parser JSON structures back into strings using the stringify method (stringify(o: (object|Array) [, opts: object]): string).
> ...

`stringify` takes a single block, has no options, and re-assembles the source with original spacing and delimiters preserved. To change the formatting, apply transforms to the block first

**New options:**

- `transforms.indent(n)` replaces the `indent` option
- `transforms.align()` aligns tag, name, type, and descriptions into fixed-width columns
- `transforms.crlf('LF' | 'CRLF')` changes line endings
- `transforms.flow(...)` combines several transforms into one
- `(block: Block) => Block` do what you like, any function like this is a transform, see the `align` implementation in [transforms/align.ts](./src/transforms/align.ts)

```js
import { parse, stringify, transforms } from 'comment-parser'

const { flow, align, indent } = transforms
const format = flow(align(), indent(2))

parse(source)
  .map((block) => stringify(format(block)))
  .join('\n')
```

## Stream

**Removed** There are no `parse.file()` and `parse.stream()` in 1.x. Read the entire file first and then parse it

```js
import { readFile } from 'node:fs/promises'
import { parse } from 'comment-parser'

const blocks = parse(await readFile('path/to/file.js', 'utf8'))
```
