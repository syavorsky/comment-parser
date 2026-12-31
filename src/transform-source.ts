import { Block, Line } from './primitives.js';
import { rewireSource } from './util.js';

export default function transformSource(
  block: Block,
  update: (line: Line) => Line
): Block {
  return rewireSource({
    ...block,
    source: block.source.map(update),
    // rewireSource replaces the source array on each tag in place.
    tags: block.tags.map((tag) => ({ ...tag })),
  });
}
