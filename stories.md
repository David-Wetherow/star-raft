---
layout: default
title: Stories
permalink: /stories/
no_story: true
---
I’ve always found that the method makes the most sense through stories - about real people, real circles, and what happened when someone said “Come, have coffee, and help us think about this for a while.” Each page of this site has a story stone. This is where those stories live.

<p class="note">Stories are being gathered now. Each one will be shared with the permission of the people in it.</p>

{% assign story_pages = site.pages | where_exp: "p", "p.stones or p.stones_collection" | where_exp: "p", "p.no_story != true" | sort: "url" %}
{% for p in story_pages %}
<h2 id="{{ p.url | slugify }}">{{ p.title }}</h2>
<p class="note">A story for <a href="{{ p.url | relative_url }}">{{ p.title }}</a> is coming.</p>
{% endfor %}
