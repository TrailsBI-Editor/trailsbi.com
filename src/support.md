---
layout: layouts/page.njk
title: Support for TrailsBI
description: Get help with TrailsBI, the offline lineage and model health tool for Power BI projects. Report a problem, ask for a feature, or contact us privately.
permalink: /support/
---
<h1>Get support</h1>
<p class="lede">TrailsBI is free and open source. Help comes from the people who build it, as quickly as we can manage.</p>

<ul class="routes">
  <li>
    <h2>Report a problem or ask for a feature</h2>
    <p>Open an issue on GitHub. The form asks for what we need to reproduce it.</p>
    <a href="https://github.com/trailsbi/trailsbi/issues/new/choose">TrailsBI issues</a>
    <a href="https://github.com/trailsbi/trailsbi-visual/issues">Power BI visual issues</a>
  </li>
  <li>
    <h2>Email us</h2>
    <p>For anything you would rather not post in public.</p>
    <a href="mailto:{{ site.email }}">{{ site.email }}</a>
  </li>
  <li>
    <h2>Report a security issue</h2>
    <p>Privately, through GitHub's security advisories, never in a public issue.</p>
    <a href="https://github.com/trailsbi/trailsbi/security/advisories/new">Report privately</a>
  </li>
</ul>

<div class="note">
  <p><strong>Never attach a client's project.</strong> No real table names, screenshots, <code>cache.abf</code> or TrailsBI table. If you can, reproduce the problem on one of Microsoft's <a href="/samples/">sample reports</a>.</p>
  <p><strong>Include</strong> your Python version, whether the model is TMDL or model.bim, the full error message, and the output of:</p>
  <div class="cmd"><code id="cmd-version">trailsbi --version</code><button class="copy" type="button" data-copy="cmd-version">Copy</button></div>
</div>

<h2>Common questions</h2>
<div class="faq">
  <details><summary>'trailsbi' is not recognized after pip install</summary><p>pip put the command in a folder that is not on your PATH. The one-time fix needs no admin rights: <a href="/setup/">Install and setup</a>.</p></details>
  <details><summary>I only have a .pbix file</summary><p>In Power BI Desktop: File, Save as, Power BI project (.pbip). TrailsBI reads that folder.</p></details>
  <details><summary>I can't see the TrailsBI page</summary><p>It is hidden in view mode: in Power BI Desktop it shows among the page tabs with a hidden-page icon; report readers in the service never see it. If <code>--embed</code> said it did not add the page, the report is not in the PBIR format: in Desktop turn on File, Options and settings, Options, Preview features, "Store reports using enhanced metadata format (PBIR)", save, and run <code>--embed</code> again.</p></details>
  <details><summary>The visual says to add the Chunk column</summary><p>You added the visual yourself. Run <code>trailsbi "your-pbip-project-path" --embed</code> with the project closed in Power BI Desktop, open it and refresh. The table is hidden: in the Data pane, turn on View hidden, then drag TrailsBI Chunk onto the visual. Or use the TrailsBI page that <code>--embed</code> adds, which is already set up.</p></details>
  <details><summary>The visual says the TrailsBI table was written by an older trailsbi</summary><p>Visual 1.0.1 and later read a one-column table that trailsbi 1.2.2 and later write. Update TrailsBI, then run <code>trailsbi "your-pbip-project-path" --embed</code> again with the project closed, open it and refresh.</p>
    <div class="cmd"><span class="pm" role="group" aria-label="Update with"><button type="button" data-pm="pip" aria-pressed="true">pip</button><button type="button" data-pm="uv" aria-pressed="false">uv</button></span><code id="cmd-update" data-pip="pip install -U trailsbi" data-uv="uv tool upgrade trailsbi">pip install -U trailsbi</code><button class="copy" type="button" data-copy="cmd-update">Copy</button></div></details>
  <details><summary>The visual says a part of the TrailsBI data is missing</summary><p>Remove any filters on the visual, or on the page, that apply to the TrailsBI table, and refresh the table.</p></details>
  <details><summary>The visual is blocked in the Power BI service</summary><p>The visual that <code>--embed</code> adds is saved the way a visual imported from a file is, so it needs the tenant setting <em>Allow visuals created using the Power BI SDK</em>. If it is off, ask your Power BI admin to turn it on or to add the TrailsBI visual as an organizational visual. The TrailsBI visual from AppSource doesn't need that setting: in Power BI Desktop, choose Get more visuals in the Visualizations pane and add TrailsBI, or <a href="{{ site.marketplace }}">get it on Microsoft Marketplace</a>, then drag the hidden TrailsBI Chunk column onto it.</p></details>
  <details><summary>The visual shows old results</summary><p>The visual shows the TrailsBI table as of your last <code>--embed</code>. After changing the model or report, run <code>trailsbi --embed</code> again and refresh.</p></details>
</div>
