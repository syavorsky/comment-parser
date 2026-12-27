import { Spec, Line, BlockMarkers, Markers } from '../../primitives.js';
import { Tokenizer } from './index.js';

/**
 * Walks over provided lines joining description token into a single string.
 * */
export type Joiner = (lines: Line[], markers?: BlockMarkers) => string;

/**
 * Shortcut for standard Joiners
 * compact - strip surrounding whitespace and concat lines using a single string
 * preserve - preserves original whitespace and line breaks as is
 * dedent - same as preserve, but strips the common indentation and the blank lines around
 */
export type Spacing = 'compact' | 'preserve' | 'dedent' | Joiner;

/**
 * Makes no changes to `spec.lines[].tokens` but joins them into `spec.description`
 * following given spacing srtategy
 * @param {Spacing} spacing tells how to handle the whitespace
 * @param {BlockMarkers} markers tells how to handle comment block delimitation
 */
export default function descriptionTokenizer(
  spacing: Spacing = 'compact',
  markers: BlockMarkers = Markers
): Tokenizer {
  const join = getJoiner(spacing);
  return (spec: Spec): Spec => {
    spec.description = join(spec.source, markers);
    return spec;
  };
}

export function getJoiner(spacing: Spacing): Joiner {
  if (spacing === 'compact') return compactJoiner;
  if (spacing === 'preserve') return preserveJoiner;
  if (spacing === 'dedent') return dedentJoiner;

  return spacing;
}

function compactJoiner(lines: Line[], markers: BlockMarkers = Markers): string {
  return lines
    .map(({ tokens: { description } }: Line) => description.trim())
    .filter((description) => description !== '')
    .join(' ');
}

const lineNo = (num: number, { tokens }: Line, i: number) =>
  tokens.type === '' ? num : i;

const getDescription = ({ tokens }: Line) =>
  (tokens.delimiter === '' ? tokens.start : tokens.postDelimiter.slice(1)) +
  tokens.description;

// lines holding the description, with no empty opening and closing ones
function getDescriptionLines(lines: Line[], markers: BlockMarkers): Line[] {
  if (lines.length === 0) return lines;

  // skip the opening line with no description
  if (
    lines[0].tokens.description === '' &&
    lines[0].tokens.delimiter === markers.start
  )
    lines = lines.slice(1);

  // skip the closing line with no description
  const lastLine = lines[lines.length - 1];

  if (
    lastLine !== undefined &&
    lastLine.tokens.description === '' &&
    lastLine.tokens.end.endsWith(markers.end)
  )
    lines = lines.slice(0, -1);

  // description starts at the last line of type definition
  return lines.slice(lines.reduce(lineNo, 0));
}

function preserveJoiner(
  lines: Line[],
  markers: BlockMarkers = Markers
): string {
  return getDescriptionLines(lines, markers).map(getDescription).join('\n');
}

function dedentJoiner(lines: Line[], markers: BlockMarkers = Markers): string {
  // text following the opening marker, tag, type, or name has no indentation of its own
  const isInline = ({ tokens }: Line) =>
    tokens.delimiter === markers.start ||
    tokens.tag + tokens.type + tokens.name !== '';

  const parts = getDescriptionLines(lines, markers).map((line) => {
    const text = getDescription(line);
    return isInline(line)
      ? { text: text.trimStart(), isInline: true }
      : { text, isInline: false };
  });

  const indent = parts
    .filter(({ text, isInline }) => !isInline && text.trim() !== '')
    .reduce((min, { text }) => Math.min(min, text.search(/\S/)), Infinity);

  return parts
    .map(({ text, isInline }) => (isInline ? text : text.slice(indent)))
    .join('\n')
    .replace(/^\s*\n/, '')
    .trimEnd();
}
