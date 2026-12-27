import { Block, Line, Tokens } from '../primitives.js';

/** Takes either the entire block or any set of lines, e.g. `Spec.source` */
export type Stringifier = (source: Block | Line[]) => string;

function join(tokens: Tokens): string {
  return (
    tokens.start +
    tokens.delimiter +
    tokens.postDelimiter +
    tokens.tag +
    tokens.postTag +
    tokens.type +
    tokens.postType +
    tokens.name +
    tokens.postName +
    tokens.description +
    tokens.end +
    tokens.lineEnd
  );
}

export default function getStringifier(): Stringifier {
  return (source: Block | Line[]): string =>
    (Array.isArray(source) ? source : source.source)
      .map(({ tokens }) => join(tokens))
      .join('\n');
}
