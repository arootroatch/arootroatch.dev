import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { AUDIENCE_KEYS } from './lib/posts';

// Tags are the only taxonomy: 1–2 technologies (logos come from src/lib/tech.ts)
// plus at most 1–2 topics. Keep the vocabulary small and consistently cased.
const tags = z.array(z.string()).default([]);
// Who it's for; see AUDIENCES in src/lib/posts.ts.
const audience = z.array(z.enum(AUDIENCE_KEYS)).min(1).default(['developers']);

// Posts written here. Entry id = filename sans .md, so URLs stay /blog/<old-slug>.
const blog = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/blog',
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    // Only set when a post was revised after publishing; shown on the post.
    updated: z.coerce.date().optional(),
    tags,
    audience,
    featured: z.boolean().default(false),
    // Set on a post also published on the Clean Coders blog: the site then
    // links there, and this copy is only a backup with no page of its own.
    // Delete the line to publish the copy here instead.
    cleanCoders: z.url().optional(),
  }),
});

export const collections = { blog };
