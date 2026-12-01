import createMDX from "@next/mdx";
import rehypePrettyCode from "rehype-pretty-code";

/**
 * Papers in the Wild: Next.js config.
 *
 * Served at https://baagad-ai.github.io/papersinthewild/ (GitHub project pages).
 * Custom domain dropped 2026-12-01 (see D:\AI\hubs\papers-in-the-wild\plan-2026-12.md).
 * Re-adding a domain means removing basePath here, in app/lib/site.ts and in
 * scripts/preview.mjs.
 */
const SITE_BASE_PATH = "/papersinthewild";

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  basePath: SITE_BASE_PATH,
  images: { unoptimized: true },
  pageExtensions: ["ts", "tsx", "js", "jsx", "md", "mdx"],
};

const remarkPlugins = [];
const rehypePlugins = [
  [
    rehypePrettyCode,
    {
      theme: "github-light",
      keepBackground: false,
      onVisitLine(node) {
        if (node.children.length === 0) {
          node.children = [{ type: "text", value: " " }];
        }
      },
    },
  ],
];

const withMDX = createMDX({
  extension: /\.mdx?$/,
  remarkPlugins,
  rehypePlugins,
});

export default withMDX(nextConfig);
