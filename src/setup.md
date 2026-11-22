---
layout: layouts/page.njk
permalink: /setup/
title: Install TrailsBI and fix common setup issues
description: Install TrailsBI with pip, uv or as a single file, and fix the Windows "trailsbi is not recognized" PATH warning in a minute, with no admin rights.
extraCss: [pages.css]
breadcrumbs: [{ name: Install and setup, url: /setup/ }]
---
{% from "macros/components.njk" import cmd with context %}
<h1>Install and setup</h1>
<p class="lede">TrailsBI needs Python 3.9 or later and nothing else. Pick one way to install it, run it on a Power BI project, and fix the one warning Windows users sometimes see.</p>

<h2>Install</h2>
<p>With pip or uv. Either installs for your user account only, with no admin rights:</p>
{{ cmd("cmd-install", "pip install trailsbi", "uv tool install trailsbi") }}
<p>Or, with no install at all, download <code>trailsbi.pyz</code> from the <a href="{{ site.github }}/releases/latest">latest release</a> and run it with Python:</p>
{{ cmd("cmd-pyz", 'python trailsbi.pyz "D:\\Reports\\Sales"') }}
<p>Each release lists SHA-256 checksums in <code>SHA256SUMS.txt</code>; the <a href="/trust/">Trust page</a> shows how to check them.</p>

<h2>Run it</h2>
<p>In Power BI Desktop, save the report as a Power BI project (File, Save as, Power BI project). Then point TrailsBI at the project file or its folder:</p>
{{ cmd("cmd-run", 'trailsbi "D:\\Reports\\Sales\\Sales.pbip" --open') }}
<p>It writes one HTML page to the current folder and, with <code>--open</code>, opens it in your browser.</p>

<h2>Update</h2>
{{ cmd("cmd-update", "pip install -U trailsbi", "uv tool upgrade trailsbi", "Update with") }}

<h2 id="path-warning">Warning: the script trailsbi.exe is installed in '...\Scripts' which is not on PATH</h2>
<p>On Windows, Python from the Microsoft Store or the Python install manager puts commands installed with pip in a Scripts folder that is not on your PATH. pip warns about it while installing, and running <code>trailsbi</code> then returns <code>'trailsbi' is not recognized</code>.</p>
<p>The fix takes a minute and needs no admin rights:</p>
<ol>
  <li>Open the Start menu.</li>
  <li>Search for <strong>Edit environment variables for your account</strong>.</li>
  <li>Select <strong>Path</strong> and click <strong>Edit</strong>.</li>
  <li>Click <strong>New</strong> and paste the folder from pip's warning. It ends in <code>\Scripts</code>.</li>
  <li>Click <strong>OK</strong>, then <strong>OK</strong> again.</li>
</ol>
<p>Windows that were already open keep the old PATH, so run it in a new PowerShell or Command Prompt window:</p>
{{ cmd("cmd-retry", 'trailsbi "your-PBIP-project-folder-or-file-path"') }}

<div class="note">
  <p><strong>Installed with uv?</strong> Run <code>uv tool update-shell</code> once, which adds uv's tool folder to your PATH, then open a new terminal.</p>
  <p><strong>Still not recognized?</strong> Check which Python pip used with <code>python -m pip --version</code>, and that <code>pip install trailsbi</code> ran with that same Python. Or use <code>python -m trailsbi</code>, which needs no PATH change.</p>
</div>

<p>Something else? See <a href="/support/">support</a>.</p>
