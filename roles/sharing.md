---
layout: default
mark: people
illo: sharing
title: Sharing the roles
permalink: /roles/sharing/
stones:
  - title: "The roles"
    sub: "facilitator, convenor, introducer ..."
    href: "#roles-table"
    mark: ring
  - title: "What each person brings"
    sub: "gifts waiting to be noticed"
    href: "#carry-on-board"
    mark: shell
---
In a good circle, everyone has a job - and everyone knows it. Here are the jobs in a Good Life Circle. We **take turns** at them, so nobody carries the whole load, and everybody learns the ropes. (The facilitator’s job includes modelling each one and coaching the next person into it. Get the last communicator to coach the next communicator.)

<span id="roles-table"></span>

| The job | What it involves |
|---|---|
{%- assign turns = site.data.roles | where: "group", "turns" %}
{%- for r in turns %}
| **{{ r.plain }}** | {{ r.what }} |
{%- endfor %}

These jobs sit alongside who we are in the circle, which doesn’t rotate:

{% assign who = site.data.roles | where: "group", "who" %}
{%- for r in who %}
- **{{ r.plain }}.** {{ r.what }}
{%- endfor %}

If you learned these roles by their sailing names - Skipper, Navigator, Harbour Pilot and the rest - you’ll find them in [the Star Raft story]({{ '/metaphor/' | relative_url }}#old-names).

## What does each person bring? {#carry-on-board}

For each person in the circle, the mapper asks about their interests, passions, skills and gifts, profession, culture and traditions, values, dreams and hopes, projects, concrete resources, valued social roles, what they are curious about or searching for, and the burning questions they bring. You’ll be surprised what’s been there all along, waiting to be noticed.
