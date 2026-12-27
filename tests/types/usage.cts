import { parse, tokenizers, Block, Options } from 'comment-parser';
import tag from 'comment-parser/parser/tokenizers/tag';

const options: Partial<Options> = {
  spacing: 'preserve',
  tokenizers: [tag(), tokenizers.type('preserve')],
};

export const blocks: Block[] = parse('/** @tag */', options);

// @ts-expect-error fails if the types resolve to `any`
export const wrong: string = parse('/** @tag */');
