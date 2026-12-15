---
layout: default
illo: map
title: The whole journey
crumb: The whole journey
permalink: /map/
mark: path
no_story: true
notes: false
short: how it all fits together
---
Here is the whole thing on one page: where a circle starts, the eight steps we walk together, and where to find help along the way. Every step opens its own page. Come back here any time you feel lost.

## The planning journey {#journey}

<div class="journey" role="list">
  {%- assign person = site.pages | where: "url", "/roles/person-at-center/" | first -%}
  {%- assign steps = site.pages | where_exp: "p", "p.step" | sort: "step" -%}
  <div class="j-stage" role="listitem">
    <span class="j-label">Start</span>
    <a class="pebble-item is-person j-node" href="{{ person.url | relative_url }}" data-progress="{{ person.url | relative_url }}">
      <span class="pebble">{% include mark.html name="person" %}<span class="pebble-title">Gather your circle</span></span>
      <span class="pebble-note">get to know the person</span>
    </a>
  </div>
  {%- for st in steps %}
  <span class="j-arrow" aria-hidden="true">→</span>
  <div class="j-stage" role="listitem">
    <span class="j-label">Step {{ st.step }}</span>
    <a class="pebble-item j-node" href="{{ st.url | relative_url }}" data-progress="{{ st.url | relative_url }}">
      <span class="pebble">{% include mark.html name=st.mark %}<span class="pebble-title">{{ st.title }}</span></span>
    </a>
  </div>
  {%- endfor %}
  <span class="j-arrow" aria-hidden="true">→</span>
  <div class="j-stage j-loop" role="listitem">
    <span class="j-label">Then</span>
    <a class="j-loop-link" href="{{ '/plan/first-steps/' | relative_url }}#workbook">↻ The next meeting</a>
    <span class="pebble-note">We come back to the person, celebrate what's done, and walk the steps again.</span>
  </div>
</div>

Along the way, the [Wayfinder]({{ '/journey/' | relative_url }}) holds the whole plan in one place. At the end of each session it draws the plan as a PATH on one page, and **Download the plan** keeps a copy for your circle.

## Where to find help {#help}

<div class="j-groups">
{%- for g in site.nav_groups %}
  <section class="j-group">
    <h3>{{ g }}</h3>
    <ul>
    {%- for n in site.nav -%}{%- if n.group == g and n.url != page.url -%}
      {%- assign np = site.pages | where: "url", n.url | first -%}
      <li><a href="{{ n.url | relative_url }}">{{ n.title }}</a>
      {%- assign kids = site.pages | where_exp: "p", "p.url contains n.url" | sort: "title" -%}
      {%- assign shown = 0 -%}
      {%- capture sub -%}{%- for k in kids -%}{%- if k.url != n.url and k.title and k.step == nil and n.url != "/" -%}<li><a href="{{ k.url | relative_url }}">{{ k.crumb | default: k.title }}</a></li>{%- endif -%}{%- endfor -%}{%- endcapture -%}
      {%- if n.url == "/teachers/" -%}{%- capture sub -%}{%- assign ts = site.teachers | sort: "order" -%}{%- for t in ts -%}<li><a href="{{ t.url | relative_url }}">{{ t.title }}</a></li>{%- endfor -%}{%- endcapture -%}{%- endif -%}
      {%- if sub != "" -%}<ul>{{ sub }}</ul>{%- endif -%}
      </li>
    {%- endif -%}{%- endfor %}
    </ul>
  </section>
{%- endfor %}
</div>

## For the people building this site {#builders}

This part is for whoever is shaping the site. It reads every page and flags the places a visitor could get lost: pages nothing links to, pages that lead nowhere, pages still waiting for David's words, and steps with no planning form.

{%- assign all = site.pages | where_exp: "p", "p.title" -%}
<script type="application/json" id="site-pages">[
{%- for p in all -%}{%- unless p.url contains ".json" or p.url contains ".css" or p.url contains "404" -%}{"url":{{ p.url | relative_url | jsonify }},"title":{{ p.title | jsonify }},"step":{{ p.step | default: 0 }},"form":{% if p.workbook or p.url contains "planner" %}true{% else %}false{% endif %}},{%- endunless -%}{%- endfor -%}
{%- for t in site.teachers -%}{"url":{{ t.url | relative_url | jsonify }},"title":{{ t.title | jsonify }},"step":0,"form":false}{% unless forloop.last %},{% endunless %}{%- endfor -%}
]</script>

<div class="health" id="health">
  <p><button class="btn" type="button" id="health-run">Check every page</button> <span class="health-status" aria-live="polite"></span></p>
  <div class="health-out"></div>
</div>
<script src="{{ '/assets/sitehealth.js' | relative_url }}?v={{ site.time | date: '%s' }}" defer></script>
