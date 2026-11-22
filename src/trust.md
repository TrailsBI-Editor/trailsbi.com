---
layout: layouts/page.njk
permalink: /trust/
title: Trust | TrailsBI
description: What TrailsBI reads and never touches, how releases are built and verified, what its output contains, and what is not done yet, for a security review.
extraCss: [pages.css]
breadcrumbs: [{ name: Trust, url: /trust/ }]
---
{% from "macros/components.njk" import cmd with context %}
<h1>Trust</h1>
<p class="lede">TrailsBI is often run on semantic models whose names and logic are sensitive. These are the facts a security reviewer asks for, with what is not done yet stated as plainly as what is.</p>

<h2>What it reads</h2>
<ul>
  <li>Semantic model metadata: TMDL folders, <code>model.bim</code>, <code>definition.pbism</code>.</li>
  <li>Report metadata: PBIR folders, legacy <code>report.json</code>, <code>definition.pbir</code>.</li>
  <li>Power Query (M) expressions and DAX formulas, as text.</li>
</ul>

<h2>What it never touches</h2>
<ul>
  <li><code>cache.abf</code> or any other file holding imported data. Row-level data is never read.</li>
  <li>The Power BI service, XMLA endpoints or any tenant API.</li>
  <li>Credentials, gateways or connection secrets.</li>
</ul>

<h2>What it does and doesn't do</h2>
<ul>
  <li>No network calls of any kind, and no telemetry.</li>
  <li>No registry changes and no admin rights. It installs per user with <code>pip</code> or <code>uv</code>, or runs as a single file, <code>trailsbi.pyz</code>, with any Python 3.9 or later.</li>
  <li>No dependencies beyond the Python standard library, so there are no third-party packages to pin or audit.</li>
  <li>No writes to your project folders. The only file it creates is the HTML page, where you choose. The one exception is <code>--embed</code>, which you run on purpose: it writes the hidden TrailsBI table (one <code>.tmdl</code> file and one line in <code>model.tmdl</code>, or one table in <code>model.bim</code>), and in a PBIR report the TrailsBI page (one page folder and its entry in <code>pages/pages.json</code>), the visual's files under <code>CustomVisuals/</code>, and the visual's entry in <code>definition/report.json</code>. Run again, it replaces the table and updates the TrailsBI page's <code>visual.json</code>. It touches nothing else.</li>
  <li>Deterministic, rule-based analysis. No AI service is called, and the same project gives the same findings every time.</li>
</ul>

<h2>What the output contains</h2>
<p>One self-contained HTML file. It loads no external scripts, fonts or images, and its Content-Security-Policy blocks network access from the page itself.</p>
<p>It does contain your model's table, column and measure names, the DAX and Power Query, data source addresses, and any filter or slicer values written in the report definition. Treat the page like the project files it came from, and share it where those may go. The same applies to the TrailsBI table that <code>--embed</code> writes.</p>

<h2>How releases are built</h2>
<ul>
  <li>Every release is built in GitHub Actions from a public <code>v*</code> tag in <a href="{{ site.github }}">github.com/trailsbi/trailsbi</a>.</li>
  <li>It is published to PyPI with trusted publishing, so no PyPI API token is stored anywhere.</li>
  <li>Each GitHub release includes <code>SHA256SUMS.txt</code> with the SHA-256 checksums of the wheel, the source package and <code>trailsbi.pyz</code>.</li>
  <li>The code is Apache-2.0 and small enough to read before you approve it.</li>
</ul>
<p>To verify a download on Windows:</p>
{{ cmd("cmd-hash-win", "certutil -hashfile trailsbi.pyz SHA256") }}
<p>On macOS or Linux:</p>
{{ cmd("cmd-hash-nix", "shasum -a 256 trailsbi.pyz") }}

<h2 id="not-done-today">Not done today</h2>
<ul>
  <li>Code signing of release files.</li>
  <li>An SBOM. With no third-party dependencies it would list only TrailsBI itself, but some reviews require one.</li>
  <li>Build provenance attestations for release files.</li>
</ul>
<p>If your review needs one of them, say so on the <a href="/feedback/">feedback page</a>.</p>

<h2>Reporting a vulnerability</h2>
<p>Use GitHub's private vulnerability reporting: <a href="{{ site.github }}/security/advisories/new">report a vulnerability privately</a>. Please don't open a public issue.</p>

<h2>Privacy</h2>
<p>TrailsBI collects nothing about you or your reports. The full <a href="/privacy/">privacy policy</a> covers the tool, the Power BI visual and this website.</p>
