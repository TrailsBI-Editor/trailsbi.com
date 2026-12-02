// A docs page's title, description and breadcrumb come from its entry in docs/nav.json. It's dated by the
// release it was built from, for the sitemap and the structured data.
export default {
  jsonld: "article",
  eleventyComputed: {
    title: (d) => `${d.doc.title} | TrailsBI docs for Power BI`,
    question: (d) => d.doc.title,
    description: (d) => d.doc.description,
    updated: (d) => d.release.date,
    breadcrumbs: (d) => [{ name: "Docs", url: "/docs/" }, { name: d.doc.title, url: d.doc.url }],
  },
};
