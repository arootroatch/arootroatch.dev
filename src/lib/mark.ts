import { readFileSync } from 'node:fs';

/**
 * The favicon's drawing, to inline where CSS needs to reach its parts:
 * .tile (the background) and .cursor (the prompt's underscore).
 */
export const mark = readFileSync('public/favicon.svg', 'utf8').replace(/<!--[\s\S]*?-->\s*/, '');
