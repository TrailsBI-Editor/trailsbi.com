---
layout: layouts/page.njk
permalink: /privacy/
title: Privacy policy | TrailsBI
description: TrailsBI collects nothing about you or your reports. How the trailsbi tool, the TrailsBI visual for Power BI and the trailsbi.com website handle data.
extraCss: [pages.css]
breadcrumbs: [{ name: Privacy, url: /privacy/ }]
---
<h1>Privacy policy</h1>
<p class="lede">TrailsBI collects nothing about you or your reports. The tool and the visual run on your computer and inside Power BI, and send nothing to us or anyone else.</p>
<p class="meta-line">Effective 17 November 2026. Questions: <a href="mailto:{{ site.email }}">{{ site.email }}</a></p>

<p>This policy covers the <strong>trailsbi</strong> command line tool, the <strong>TrailsBI visual</strong> for Power BI and this website, <strong>trailsbi.com</strong>.</p>

<h2>The trailsbi tool</h2>
<ul>
  <li>Runs on your computer. It reads the metadata files of a Power BI project (PBIP): model and report definitions. It never opens <code>cache.abf</code> or any imported data.</li>
  <li>Makes no network calls and has no telemetry, analytics or usage statistics.</li>
  <li>Writes the HTML report only where you choose. It changes your project only when you run <code>--embed</code>, which adds a hidden table, <code>TrailsBI</code>, to your semantic model, and a hidden TrailsBI page with the TrailsBI visual to your report.</li>
</ul>

<h2>The TrailsBI visual</h2>
<ul>
  <li>Runs inside Power BI's sandbox for custom visuals. It reads only the field you add to it: the Chunk column of the TrailsBI table.</li>
  <li>Makes no network calls and sends nothing to TrailsBI or anyone else. It asks Power BI for no web access.</li>
  <li>A link in the visual opens only when you click it, and Power BI asks you first.</li>
  <li>The TrailsBI table holds your model's table, column and measure names, DAX and data source addresses. It lives in your semantic model under your organization's Power BI settings and permissions. Anyone who can open the report can read it in the visual.</li>
</ul>

<h2>This website</h2>
<ul>
  <li>No cookies, analytics, advertising or tracking scripts. Fonts and images are served from this site.</li>
  <li>The demo video on the home page loads from YouTube's privacy-enhanced player (youtube-nocookie.com) only when you press play. Until then nothing is requested from YouTube; once it plays, <a href="https://policies.google.com/privacy">Google's privacy policy</a> applies to the video.</li>
  <li>If you switch between light and dark mode, or between pip and uv in the install commands, that choice is saved in your browser's local storage, on your device only.</li>
  <li>The site is hosted on GitHub Pages. GitHub logs visitors' IP addresses for security purposes; see <a href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection">GitHub Pages data collection</a> and the <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub Privacy Statement</a>.</li>
</ul>

<h2>Downloads</h2>
<p>You download trailsbi from PyPI or GitHub and the visual from GitHub or Microsoft Marketplace. Those services' own privacy policies apply to the download, not this one.</p>

<h2>When you contact us</h2>
<p>If you email us or open a GitHub issue, we use what you send only to answer you. GitHub issues are public, so never include a client's names, files or screenshots.</p>

<h2>What we never do</h2>
<p>We do not collect, sell or share personal data, because we hold none. There are no accounts to sign in to.</p>

<h2>Changes</h2>
<p>If this policy changes, this page shows the new effective date. Material changes are also noted in the release notes on GitHub. The 16 November 2026 update added the saved pip or uv choice on this website; the 17 November 2026 update adds the demo video.</p>
