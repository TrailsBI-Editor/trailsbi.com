// Per-sample page data for sample.njk: title, description and breadcrumbs from that page's sample.
export default {
  eleventyComputed: {
    title: (d) => (d.s ? `${d.s.title} sample in TrailsBI: lineage, model and health` : d.title),
    description: (d) => (d.s ? d.s.description || d.s.summary : d.description),
    breadcrumbs: (d) => (d.s ? [{ name: "Samples", url: "/samples/" }, { name: d.s.title, url: d.page.url }] : d.breadcrumbs),
  },
};
