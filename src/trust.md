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
  <li>Semantic model metadata: TMDL folders, <code>model.bim</code>, <code>definition.pbism</code>, <code>modelReference.json</code>.</li>
  <li>Report metadata: PBIR folders, legacy <code>report.json</code>, <code>definition.pbir</code>.</li>
  <li>Power Query (M) expressions and DAX formulas, as text.</li>
  <li>The Git commit and branch, read from the files in <code>.git</code> without running Git, to note them with a saved run.</li>
  <li><code>trailsbi scan</code> searches every text file of the reports and models and the <code>.pbip</code> files next to them. In <code>.pbi</code> folders it reads only <code>unappliedChanges.json</code>.</li>
</ul>

<h2>What it never touches</h2>
<ul>
  <li><code>cache.abf</code> or any other file holding imported data. Row-level data is never read.</li>
  <li>The Power BI service, XMLA endpoints or any tenant API.</li>
  <li>Gateways and the credentials Power BI stores. A password that someone typed into the project's files is part of what it reads.</li>
</ul>

<h2>What it does and doesn't do</h2>
<ul>
  <li>No network calls of any kind, and no telemetry. A path in a project that leads to another machine (<code>\\server\share</code>) isn't opened, unless the project you point TrailsBI at is on that share itself.</li>
  <li>No registry changes and no admin rights. It installs per user with <code>pip</code> or <code>uv</code>, or runs as a single file, <code>trailsbi.pyz</code>, with any Python 3.9 or later.</li>
  <li>No dependencies beyond the Python standard library, so there are no third-party packages to pin or audit.</li>
  <li>No writes to your project's files. The one exception is <code>--embed</code>, which you run on purpose: it writes the hidden TrailsBI table (one <code>.tmdl</code> file and one line in <code>model.tmdl</code>, or one table in <code>model.bim</code>), and in a PBIR report the TrailsBI page (one page folder and its entry in <code>pages/pages.json</code>), the visual's files under <code>CustomVisuals/</code>, and the visual's entry in <code>definition/report.json</code>. Run again, it replaces the table and updates the TrailsBI page's <code>visual.json</code>. It touches nothing else.</li>
  <li>The files it creates are the HTML page, the reports of <code>trailsbi diff</code> and <code>trailsbi scan</code>, and <a href="#saved-runs">saved runs</a> in your user profile. Apart from saved runs, they go in the folder you run TrailsBI in, unless you choose another place. They are in the project's folder only when you run it there or choose it.</li>
  <li>Deterministic, rule-based analysis. No AI service is called, and the same project gives the same findings every time.</li>
</ul>

<h2>What the output contains</h2>
<p>The page is one self-contained HTML file. It loads no external scripts, fonts or images, and its Content-Security-Policy blocks network access from the page itself. The pages of <code>diff</code> and <code>scan</code> load nothing either, and have no script. Links to trailsbi.com open only when you click them.</p>
<p><strong>The page, saved runs and diffs show the project as it is.</strong> They contain table, column and measure names, the DAX and Power Query, and data source addresses. Imported data is never read, but what someone typed into the project is shown: rows in queries, values picked in filters and slicers, role members, and passwords and keys in code, addresses and connection strings. Treat them like the project files they came from, and share them where those may go. The same applies to the TrailsBI table that <code>--embed</code> writes: anyone who can open the report can read it.</p>
<p>Run <code>trailsbi scan</code> before you share any of them. It reports the passwords, keys and tokens it recognizes, rows typed into queries, the fields with values picked in filters, and merge conflicts. A secret shows only its first two characters, and typed or picked values aren't shown. It can't recognize every one, so finding nothing is no proof that there is nothing.</p>

<h2 id="saved-runs">Saved runs</h2>
<p>Each run saves a snapshot in your user profile, to compare with later using <code>trailsbi diff</code>. It is on by default, and nothing is sent anywhere.</p>
<ul>
  <li><strong>Where:</strong> <code>%LOCALAPPDATA%\TrailsBI\runs</code> on Windows, <code>~/Library/Application Support/TrailsBI/runs</code> on macOS and <code>~/.local/share/trailsbi/runs</code> on Linux. On macOS and Linux only you can read the files. On Windows they have your profile's permissions. They aren't encrypted.</li>
  <li><strong>What:</strong> everything in the project's report and model files. Next to it are the project's folder, the time, the run's name if you gave one, the Git commit and branch, and a hash. <code>diff</code> doesn't use a run that was changed after it was saved. The hash is on the same machine, so it doesn't stop somebody who changes both.</li>
  <li><strong>How long:</strong> the latest 20 unnamed runs of a project and selection are kept, and 20 incomplete ones. Named runs are kept until you delete them. Uninstalling TrailsBI doesn't delete them.</li>
  <li><strong>Delete them:</strong> <code>trailsbi runs --all --delete all</code> deletes every saved run.</li>
  <li><strong>Turn it off:</strong> <code>--no-save</code> skips one run, and the environment variable <code>TRAILSBI_HISTORY=off</code> turns it off. Set to the full path of a folder, it saves runs there instead.</li>
  <li><strong>Build servers</strong> save nothing unless <code>TRAILSBI_HISTORY</code> names a folder.</li>
</ul>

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
<p>The TrailsBI tool, visual and website collect nothing about you or your reports. The full <a href="/privacy/">privacy policy</a> covers the tool, the Power BI visual and this website.</p>
